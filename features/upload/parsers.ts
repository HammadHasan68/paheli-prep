export interface ParsedDocument {
  text: string;
  pageCount: number;
}

/**
 * Extracts plain text from a PDF, Markdown, or plain-text buffer.
 */
export async function parseDocumentBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ParsedDocument> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    const cleaned = result.text.replace(/\r\n/g, '\n').trim();
    return {
      text: cleaned,
      pageCount: Math.max(1, result.total || 1),
    };
  }

  const text = buffer.toString('utf8').replace(/\r\n/g, '\n').trim();
  const estimatedPages = Math.max(1, Math.ceil(text.length / 2500));
  return {
    text,
    pageCount: estimatedPages,
  };
}
