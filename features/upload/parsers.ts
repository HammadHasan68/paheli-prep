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
    // pdfjs-dist reads these browser APIs while loading. The worker adapter
    // installs the Node canvas polyfills before pdf-parse is imported.
    const { CanvasFactory } = await import('pdf-parse/worker');
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer, CanvasFactory });
    let result;
    try {
      result = await parser.getText();
    } finally {
      await parser.destroy();
    }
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
