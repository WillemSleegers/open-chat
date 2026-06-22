'use client';

import { Progress } from '@/components/ui/progress';
import type { LoadingProgress } from '@/lib/types';

type Props = {
  progress: LoadingProgress;
};

export function LoadingScreen({ progress }: Props) {
  const pct = Math.round(progress.progress);
  const filename = progress.file ? progress.file.split('/').pop() : '';

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background px-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Open Chat</h1>
        <p className="text-sm text-muted-foreground">
          Downloading the AI to your browser. This only happens once.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-2">
        <Progress value={pct} className="h-2" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span className="max-w-[80%] truncate font-mono">{filename}</span>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}
