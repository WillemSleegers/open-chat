"use client"

import { AlertTriangle, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { describeError } from "@/lib/errors"
import type { AppError } from "@/lib/types"

type Props = {
  error: AppError
  onRetry: () => void
  onDismiss: () => void
  disabled: boolean
}

export function GenerationErrorBanner({
  error,
  onRetry,
  onDismiss,
  disabled,
}: Props) {
  const { title, description } = describeError(error, "generate")

  return (
    <div className="shrink-0 pb-2">
      <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={onRetry}
            disabled={disabled}
          >
            <RotateCcw className="h-3 w-3" />
            Retry
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onDismiss}
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
