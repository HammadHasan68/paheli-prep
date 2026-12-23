import { NextRequest } from 'next/server';
import { getOrCreateUser } from '@/lib/auth/getUser';
import { createClient } from '@/lib/supabase/server';
import { apiError, apiSuccess } from '@/lib/security/apiResponse';
import { checkRateLimit } from '@/lib/security/rateLimit';
import {
  MAX_TEXT_LENGTH,
  MIN_TEXT_LENGTH,
  pasteUploadSchema,
  validateFileMetadata,
} from '@/features/upload/validation';
import { parseDocumentBuffer } from '@/features/upload/parsers';
import { hashContent } from '@/features/upload/hash';
import { chunkText } from '@/features/upload/chunking';
import { extractAndSaveConcepts } from '@/features/concepts/extract';

const UPLOAD_LIMIT_PER_10_MIN = 10;
const UPLOAD_WINDOW_SECONDS = 600;

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateUser();

    const rate = await checkRateLimit(
      user.id,
      'upload',
      UPLOAD_LIMIT_PER_10_MIN,
      UPLOAD_WINDOW_SECONDS
    );
    if (!rate.allowed) {
      return apiError(
        'RATE_LIMITED',
        'Too many uploads. Please wait a moment before trying again.',
        429,
        { 'Retry-After': String(rate.retryAfterSeconds) }
      );
    }

    const contentType = request.headers.get('content-type') ?? '';
    let title = '';
    let text = '';
    let pageCount = 1;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return apiError('INVALID_INPUT', 'Please select a file to upload.', 400);
      }

      const fileError = validateFileMetadata(file.name, file.size);
      if (fileError) {
        return apiError('INVALID_FILE', fileError, 400);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const parsed = await parseDocumentBuffer(buffer, file.name);
      title = file.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'Untitled Notes';
      text = parsed.text;
      pageCount = parsed.pageCount;
    } else {
      const body = await request.json().catch(() => null);
      const parsedBody = pasteUploadSchema.safeParse(body);
      if (!parsedBody.success) {
        return apiError(
          'INVALID_INPUT',
          parsedBody.error.issues[0]?.message ?? 'Invalid notes input.',
          400
        );
      }
      title = parsedBody.data.title;
      text = parsedBody.data.text;
      pageCount = Math.max(1, Math.ceil(text.length / 2500));
    }

    if (text.length < MIN_TEXT_LENGTH) {
      return apiError(
        'TEXT_TOO_SHORT',
        `Extracted text is too short (minimum ${MIN_TEXT_LENGTH} characters).`,
        400
      );
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return apiError(
        'TEXT_TOO_LONG',
        `Notes exceed the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
        400
      );
    }

    const textHash = hashContent(text);
    const supabase = await createClient();

    // Check cache by user_id + text_hash
    const { data: cachedDoc } = await supabase
      .from('documents')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('text_hash', textHash)
      .eq('status', 'ready')
      .maybeSingle();

    const chunks = chunkText(text);

    if (cachedDoc) {
      return apiSuccess({
        documentId: cachedDoc.id,
        jobId: null,
        cached: true,
        chunkCount: chunks.length,
      });
    }

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        title,
        text_hash: textHash,
        status: 'processing',
        page_count: pageCount,
      })
      .select('id')
      .single();

    if (docError || !doc) {
      console.error('Document insert error:', docError);
      return apiError('DB_ERROR', 'Failed to save document.', 500);
    }

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .insert({
        user_id: user.id,
        document_id: doc.id,
        status: 'chunking',
        progress: 50,
      })
      .select('id')
      .single();

    if (jobError || !job) {
      console.error('Job insert error:', jobError);
      return apiError('DB_ERROR', 'Failed to create processing job.', 500);
    }

    try {
      await extractAndSaveConcepts({
        userId: user.id,
        documentId: doc.id,
        jobId: job.id,
        text,
      });
    } catch (err) {
      console.error('Extraction error:', err);
      await supabase
        .from('jobs')
        .update({ status: 'failed', error: 'Concept extraction failed. Please retry.' })
        .eq('id', job.id);
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', doc.id);
      return apiError('EXTRACTION_FAILED', 'Could not extract concepts from your notes.', 502);
    }

    return apiSuccess(
      {
        documentId: doc.id,
        jobId: job.id,
        cached: false,
        chunkCount: chunks.length,
      },
      201
    );
  } catch (err) {
    console.error('Upload error:', err);
    return apiError('INTERNAL_ERROR', 'An unexpected error occurred during upload.', 500);
  }
}
