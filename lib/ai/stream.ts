import 'server-only';
import { getServerEnv } from '@/lib/env';

/**
 * Streams plain text chunks from the configured AI provider.
 */
export async function streamAIText(
  systemPrompt: string,
  userPrompt: string,
  onComplete?: (fullText: string) => Promise<void>
): Promise<ReadableStream<Uint8Array>> {
  const env = getServerEnv();
  const encoder = new TextEncoder();

  if (env.AI_PROVIDER === 'gemini') {
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.4 },
        }),
      }
    );

    if (!res.ok || !res.body) {
      throw new Error(`Gemini stream error: ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    return new ReadableStream<Uint8Array>({
      async pull(controller) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            if (onComplete && fullText) await onComplete(fullText);
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr || jsonStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(jsonStr) as {
                candidates?: { content?: { parts?: { text?: string }[] } }[];
              };
              const chunk = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
              if (chunk) {
                fullText += chunk;
                controller.enqueue(encoder.encode(chunk));
              }
            } catch {
              // Ignore partial SSE frames
            }
          }
        }
      },
    });
  }

  // Fallback non-SSE stream wrapper for OpenAI / OpenRouter / Anthropic
  const isOpenRouter = env.AI_PROVIDER === 'openrouter';
  const apiKey = isOpenRouter
    ? env.OPENROUTER_API_KEY
    : env.AI_PROVIDER === 'openai'
      ? env.OPENAI_API_KEY
      : env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error(`${env.AI_PROVIDER.toUpperCase()} API key is not configured`);

  const url = isOpenRouter
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : env.AI_PROVIDER === 'openai'
      ? 'https://api.openai.com/v1/chat/completions'
      : 'https://api.anthropic.com/v1/messages';

  const headers: Record<string, string> =
    env.AI_PROVIDER === 'openai' || isOpenRouter
      ? { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }
      : {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        };

  const body =
    env.AI_PROVIDER === 'openai' || isOpenRouter
      ? JSON.stringify({
          model: isOpenRouter ? env.OPENROUTER_MODEL : 'gpt-4o-mini',
          temperature: 0.4,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        })
      : JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 2048,
          temperature: 0.4,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        });

  const res = await fetch(url, { method: 'POST', headers, body });
  if (!res.ok) throw new Error(`${env.AI_PROVIDER} API error: ${res.status}`);

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    content?: { text?: string }[];
  };
  const text =
    env.AI_PROVIDER === 'openai' || isOpenRouter
      ? data.choices?.[0]?.message?.content ?? ''
      : data.content?.[0]?.text ?? '';

  if (onComplete && text) await onComplete(text);

  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
}
