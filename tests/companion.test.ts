import { describe, it, expect } from 'vitest';
import { chipRequestSchema } from '@/lib/ai/prompts/companionChip.v1';
import { COMPANION_CHIPS } from '@/features/companion/chips';

describe('Companion chips', () => {
  it('defines exactly 6 chips', () => {
    expect(COMPANION_CHIPS).toHaveLength(6);
  });

  it('rejects unknown chipIds', () => {
    const res = chipRequestSchema.safeParse({
      conceptId: '00000000-0000-0000-0000-000000000000',
      chipId: 'reveal_answer_key',
    });
    expect(res.success).toBe(false);
  });
});
