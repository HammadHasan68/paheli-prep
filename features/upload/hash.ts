import { createHash } from 'node:crypto';

/**
 * Normalizes whitespace and computes a deterministic SHA-256 hex digest
 * for content deduplication and AI response caching.
 */
export function hashContent(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}
