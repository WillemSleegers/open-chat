"use client"

import { AlertTriangle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { describeError } from "@/lib/errors"
import type { AppError } from "@/lib/types"

type Props = {
  error: AppError
  onRetry: () => void
}

export function ErrorScreen({ error, onRetry }: Props) {
  const { title, description } = describeError(error, "load")

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background px-8">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive" />
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <Button onClick={onRetry} size="lg">
        <RotateCcw className="h-4 w-4" />
        Try again
      </Button>

      <p className="max-w-md break-words text-center font-mono text-xs text-muted-foreground/70">
        {error.message}
      </p>
    </div>
  )
}
