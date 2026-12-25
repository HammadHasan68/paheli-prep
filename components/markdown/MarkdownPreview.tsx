import * as React from 'react';

function inline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-primary">{part.slice(1, -1)}</code>;
    return part;
  });
}

export function MarkdownPreview({ content }: { content: string }) {
  // Models sometimes wrap the entire Markdown response in a `markdown` fence.
  // That fence is transport formatting, so unwrap it before parsing the content.
  const normalizedContent = content
    .trim()
    .replace(/^```(?:markdown|md)\s*\r?\n([\s\S]*?)\r?\n```\s*$/i, '$1');
  const protectedContent = normalizedContent.replace(/```[\s\S]*?```/g, (code) => code.replace(/\n\s*\n/g, '\n__MARKDOWN_BLANK__\n'));
  const blocks = protectedContent.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((block) => block.replace(/__MARKDOWN_BLANK__/g, '\n\n'));
  return <div className="markdown-preview">
    {blocks.map((block, index) => {
      const value = block.trim();
      if (!value) return null;
      const fence = value.match(/^```(?:[\w+-]+)?\n([\s\S]*?)\n```$/);
      if (fence) return <pre key={index} className="overflow-x-auto rounded-xl border border-border bg-background p-4 text-sm"><code className="font-mono">{fence[1]}</code></pre>;
      const heading = value.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        const cls = level === 1 ? 'text-xl' : level === 2 ? 'text-lg' : 'text-base';
        return <h3 key={index} className={`${cls} font-semibold tracking-tight`}>{inline(heading[2])}</h3>;
      }
      const lines = value.split('\n');
      if (lines.every((line) => /^\s*[-*+]\s+/.test(line))) return <ul key={index} className="list-disc space-y-1 pl-6">{lines.map((line, i) => <li key={i}>{inline(line.replace(/^\s*[-*+]\s+/, ''))}</li>)}</ul>;
      if (lines.every((line) => /^\s*\d+[.)]\s+/.test(line))) return <ol key={index} className="list-decimal space-y-1 pl-6">{lines.map((line, i) => <li key={i}>{inline(line.replace(/^\s*\d+[.)]\s+/, ''))}</li>)}</ol>;
      return <p key={index}>{lines.map((line, i) => <React.Fragment key={i}>{i > 0 && <br />}{inline(line)}</React.Fragment>)}</p>;
    })}
  </div>;
}
