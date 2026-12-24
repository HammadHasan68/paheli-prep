import 'server-only';
import { z } from 'zod';
import { getServerEnv } from '@/lib/env';

const AI_TIMEOUT_MS = 25_000;
const MAX_RETRIES = 1;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callProviderRaw(systemPrompt: string, userPrompt: string): Promise<string> {
  const env = getServerEnv();

  if (env.AI_PROVIDER === 'gemini') {
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      },
      AI_TIMEOUT_MS
    );
    if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');
    return text;
  }

  if (env.AI_PROVIDER === 'openai' || env.AI_PROVIDER === 'openrouter') {
    const isOpenRouter = env.AI_PROVIDER === 'openrouter';
    const apiKey = isOpenRouter ? env.OPENROUTER_API_KEY : env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(`${isOpenRouter ? 'OPENROUTER_API_KEY' : 'OPENAI_API_KEY'} is not configured`);
    }

    const res = await fetchWithTimeout(
      isOpenRouter
        ? 'https://openrouter.ai/api/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: isOpenRouter ? env.OPENROUTER_MODEL : 'gpt-4o-mini',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      },
      AI_TIMEOUT_MS
    );
    if (!res.ok) {
      const retryAfter = res.headers.get('retry-after');
      const rateLimit = isOpenRouter
        ? [
            ['remaining', res.headers.get('x-ratelimit-remaining')],
            ['reset', res.headers.get('x-ratelimit-reset')],
          ]
            .filter(([, value]) => value)
            .map(([name, value]) => `${name}=${value}`)
            .join(', ')
        : '';
      const providerDetails = isOpenRouter ? (await res.text()).slice(0, 1500) : '';
      const diagnostics = [
        retryAfter ? `retry-after=${retryAfter}` : '',
        rateLimit,
        providerDetails,
      ]
        .filter(Boolean)
        .join('; ');
      throw new Error(
        `${env.AI_PROVIDER} API error: ${res.status}${diagnostics ? ` (${diagnostics})` : ''}`
      );
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error(`Empty response from ${env.AI_PROVIDER}`);
    return text;
  }

  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured');

  const res = await fetchWithTimeout(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 4096,
        temperature: 0.2,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    },
    AI_TIMEOUT_MS
  );
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const data = (await res.json()) as { content?: { text?: string }[] };
  const text = data.content?.[0]?.text;
  if (!text) throw new Error('Empty response from Anthropic');
  return text;
}

export async function generateStructuredJSON<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const raw = await callProviderRaw(systemPrompt, userPrompt);
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(cleaned);
      return schema.parse(parsed);
    } catch (err) {
      lastError = err;
      // Provider quota/auth failures will not improve with an immediate retry.
      if (err instanceof Error && /API error: 4\d\d/.test(err.message)) break;
      if (attempt < MAX_RETRIES) {
        const backoffMs = 400 * 2 ** attempt + Math.floor(Math.random() * 200);
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('AI generation failed');
}
