import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { generateStructuredJSON } from '@/lib/ai/client';
import {
  EXTRACT_CONCEPTS_SYSTEM_PROMPT,
  buildExtractConceptsUserPrompt,
  extractConceptsOutputSchema,
} from '@/lib/ai/prompts/extractConcepts.v1';

const MAX_EXTRACTION_CHARS = 18_000;

export async function extractAndSaveConcepts(params: {
  userId: string;
  documentId: string;
  jobId: string;
  text: string;
}) {
  const { userId, documentId, jobId, text } = params;
  const supabase = await createClient();

  await supabase
    .from('jobs')
    .update({ status: 'extracting', progress: 65 })
    .eq('id', jobId);

  const sample = text.slice(0, MAX_EXTRACTION_CHARS);
  const extracted = await generateStructuredJSON(
    EXTRACT_CONCEPTS_SYSTEM_PROMPT,
    buildExtractConceptsUserPrompt(sample),
    extractConceptsOutputSchema
  );

  for (let tIdx = 0; tIdx < extracted.topics.length; tIdx += 1) {
    const topicData = extracted.topics[tIdx];
    const { data: topicRow, error: topicError } = await supabase
      .from('topics')
      .insert({
        user_id: userId,
        document_id: documentId,
        name: topicData.name,
        sort_order: tIdx,
      })
      .select('id')
      .single();

    if (topicError || !topicRow) {
      throw new Error('Failed to save extracted topic');
    }

    const conceptRows = topicData.concepts.map((c, cIdx) => ({
      user_id: userId,
      document_id: documentId,
      topic_id: topicRow.id,
      title: c.title,
      summary: c.summary,
      key_points: c.key_points,
      source_snippet: c.source_snippet,
      difficulty: c.difficulty,
      prerequisites: c.prerequisites,
      sort_order: cIdx,
    }));

    const { error: conceptsError } = await supabase
      .from('concepts')
      .insert(conceptRows);

    if (conceptsError) {
      throw new Error('Failed to save extracted concepts');
    }
  }

  await supabase
    .from('jobs')
    .update({ status: 'ready', progress: 100 })
    .eq('id', jobId);

  await supabase
    .from('documents')
    .update({ status: 'ready' })
    .eq('id', documentId);
}
