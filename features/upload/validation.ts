import { z } from 'zod';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_TEXT_LENGTH = 100_000;
export const MIN_TEXT_LENGTH = 40;
export const ALLOWED_EXTENSIONS = ['.pdf', '.md', '.txt'] as const;

export const pasteUploadSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title is too long'),
  text: z
    .string()
    .trim()
    .min(MIN_TEXT_LENGTH, `Notes must be at least ${MIN_TEXT_LENGTH} characters`)
    .max(MAX_TEXT_LENGTH, `Notes must be under ${MAX_TEXT_LENGTH.toLocaleString()} characters`),
});

export function validateFileMetadata(fileName: string, sizeBytes: number): string | null {
  const lower = fileName.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return 'Unsupported file type. Please upload a PDF, Markdown (.md), or text (.txt) file.';
  }
  if (sizeBytes <= 0) {
    return 'The uploaded file is empty.';
  }
  if (sizeBytes > MAX_FILE_SIZE_BYTES) {
    return 'File is too large. Maximum size is 10 MB.';
  }
  return null;
}
