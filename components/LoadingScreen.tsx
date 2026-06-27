"use client"

import { Progress } from "@/components/ui/progress"
import type { LoadingProgress } from "@/lib/types"

type Props = {
  progress: LoadingProgress
}

export function LoadingScreen({ progress }: Props) {
  const pct = Math.round(progress.progress)
  const filename = progress.file ? progress.file.split("/").pop() : ""

  // We only have a real percentage while bytes are actively coming in. When the
  // model is served from cache there are no download events, and right after a
  // download finishes there's a (sometimes long) session-init / GPU-compile
  // step with no progress either. In those cases show an indeterminate bar
  // instead of a misleading 0%.
  const isDownloading =
    progress.total > 0 && progress.progress > 0 && progress.progress < 100

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background px-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Open Chat</h1>
        <p className="text-sm text-muted-foreground">
          {isDownloading
            ? "Downloading the model to your browser. This only happens once."
            : "Loading the model. This can take a moment."}
        </p>
      </div>

      <div className="w-full max-w-sm space-y-2">
        {isDownloading ? (
          <>
            <Progress value={pct} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="max-w-[80%] truncate font-mono">{filename}</span>
              <span>{pct}%</span>
            </div>
          </>
        ) : (
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="absolute top-0 h-full w-2/5 rounded-full bg-foreground/70"
              style={{ animation: "indeterminate-bar 1.2s ease-in-out infinite" }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
