import { describe, it, expect } from 'vitest';
import { BRAND } from '@/lib/brand';

describe('BRAND constants', () => {
  it('uses the exact PaheliPrep spelling and slug', () => {
    expect(BRAND.name).toBe('PaheliPrep');
    expect(BRAND.slug).toBe('paheli-prep');
  });
});
