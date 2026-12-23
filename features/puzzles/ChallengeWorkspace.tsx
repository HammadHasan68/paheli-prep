'use client';

import * as React from 'react';
import { PuzzleView } from '@/features/puzzles/PuzzleView';
import { CompanionPanel } from '@/features/companion/CompanionPanel';

export function ChallengeWorkspace({ conceptId }: { conceptId: string }) {
  const [puzzleId, setPuzzleId] = React.useState<string | undefined>(undefined);
  const [hasAttempted, setHasAttempted] = React.useState(false);
  const [lastAttemptText, setLastAttemptText] = React.useState<string | undefined>(undefined);

  return (
    <div className="relative grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <PuzzleView
          conceptId={conceptId}
          onPuzzleLoaded={(id) => {
            setPuzzleId(id);
            setHasAttempted(false);
            setLastAttemptText(undefined);
          }}
          onAttempted={(_id, answer) => {
            setHasAttempted(true);
            setLastAttemptText(typeof answer === 'string' ? answer : JSON.stringify(answer));
          }}
        />
      </div>
      <div>
        <CompanionPanel
          conceptId={conceptId}
          puzzleId={puzzleId}
          hasAttempted={hasAttempted}
          lastAttemptText={lastAttemptText}
        />
      </div>
    </div>
  );
}
