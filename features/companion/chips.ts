export const CHIP_IDS = [
  'hint',
  'why_wrong',
  'simpler',
  'example',
  'formula',
  'summary',
] as const;

export type ChipId = (typeof CHIP_IDS)[number];

export interface CompanionChip {
  id: ChipId;
  label: string;
  requiresAttempt?: boolean;
}

export const COMPANION_CHIPS: CompanionChip[] = [
  { id: 'hint', label: 'Give me a hint' },
  { id: 'why_wrong', label: 'Why is my answer wrong?', requiresAttempt: true },
  { id: 'simpler', label: 'Explain simpler' },
  { id: 'example', label: 'Show an example' },
  { id: 'formula', label: 'Key rule / formula' },
  { id: 'summary', label: 'Quick recap' },
];
