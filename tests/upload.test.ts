import { describe, it, expect } from 'vitest';
import { hashContent } from '@/features/upload/hash';
import { chunkText } from '@/features/upload/chunking';
import { parseDocumentBuffer } from '@/features/upload/parsers';
import { validateFileMetadata, pasteUploadSchema } from '@/features/upload/validation';

describe('Upload pipeline utilities', () => {
  it('hashes identical content with different whitespace deterministically', () => {
    const a = hashContent('Hello   world\r\n\r\nThis is a test.');
    const b = hashContent('Hello world This is a test.');
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
  });

  it('chunks long text into overlapping segments', () => {
    const longText = Array.from({ length: 10 }, (_, i) => `Paragraph ${i}: ` + 'x'.repeat(500)).join('\n\n');
    const chunks = chunkText(longText, 1200, 150);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]?.index).toBe(0);
    expect(chunks[chunks.length - 1]?.index).toBe(chunks.length - 1);
  });

  it('parses markdown and plain text buffers', async () => {
    const buf = Buffer.from('# Title\r\n\r\nSome study notes.', 'utf8');
    const parsed = await parseDocumentBuffer(buf, 'notes.md');
    expect(parsed.text).toBe('# Title\n\nSome study notes.');
    expect(parsed.pageCount).toBe(1);
  });

  it('validates file metadata and rejects unsupported extensions', () => {
    expect(validateFileMetadata('notes.pdf', 1024)).toBeNull();
    expect(validateFileMetadata('notes.md', 500)).toBeNull();
    expect(validateFileMetadata('image.png', 1024)).not.toBeNull();
    expect(validateFileMetadata('empty.txt', 0)).not.toBeNull();
  });

  it('validates pasted notes with Zod', () => {
    const valid = pasteUploadSchema.safeParse({
      title: 'Binary Search',
      text: 'Binary search works on sorted arrays by dividing the search interval in half.',
    });
    expect(valid.success).toBe(true);

    const tooShort = pasteUploadSchema.safeParse({ title: 'Hi', text: 'Too short' });
    expect(tooShort.success).toBe(false);
  });
});
