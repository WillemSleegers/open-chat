"use client"

import { Download, Gauge, HardDriveDownload } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { MODELS, getModel } from "@/lib/model"
import type { Capabilities } from "@/lib/capabilities"

type Props = {
  onLoadModel: () => void
  capabilities: Capabilities | null
  selectedModelId: string
  onSelectModel: (id: string) => void
}

function Warning({
  icon: Icon,
  children,
}: {
  icon: typeof Gauge
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-left text-xs text-muted-foreground">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
      <span>{children}</span>
    </div>
  )
}

export function WelcomeScreen({
  onLoadModel,
  capabilities,
  selectedModelId,
  onSelectModel,
}: Props) {
  // capabilities === null means detection is still running; treat as no
  // warnings yet rather than flashing false positives.
  const slowMode = capabilities ? !capabilities.webgpu : false
  const mayNotCache = capabilities ? capabilities.mayNotCache : false

  const model = getModel(selectedModelId)
  // Until detection finishes we don't know which build will be fetched, so
  // quote the larger of the two rather than promising the smaller one.
  const downloadSize = capabilities?.webgpu ? model.webgpuSize : model.wasmSize

  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background px-8">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Open Chat</h1>
        <p className="text-sm text-muted-foreground">
          A chat that runs entirely in your browser. Nothing you type is sent to
          a server, but to make that work the model has to be downloaded to your
          device first.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-3 rounded-2xl border bg-muted/30 p-4 text-sm">
        <div className="space-y-1.5">
          <Label htmlFor="model-select" className="text-muted-foreground">
            Model
          </Label>
          <Select
            value={selectedModelId}
            onValueChange={(value) => onSelectModel(value as string)}
          >
            <SelectTrigger id="model-select" className="w-full">
              {/* Base UI renders the raw value by default, so map it to the
                  display name. */}
              <SelectValue>{(value: string) => getModel(value).name}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{model.blurb}</p>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-muted-foreground">Download size</span>
          <span className="font-medium">{downloadSize}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Source</span>
          <span className="truncate font-mono text-xs">{model.id}</span>
        </div>
      </div>

      {(slowMode || mayNotCache) && (
        <div className="w-full max-w-sm space-y-2">
          {slowMode && (
            <Warning icon={Gauge}>
              WebGPU isn&apos;t available, so the model will run in a slower
              compatibility mode. Responses may take a while.
            </Warning>
          )}
          {mayNotCache && (
            <Warning icon={HardDriveDownload}>
              Your browser may not be able to cache the model (e.g. private
              browsing or limited storage), so it could re-download on each
              visit.
            </Warning>
          )}
        </div>
      )}

      <div className="flex flex-col items-center gap-2">
        <Button onClick={onLoadModel} size="lg">
          <Download className="h-4 w-4" />
          Download &amp; run model
        </Button>
        <p className="text-xs text-muted-foreground">
          Downloaded once, then cached in your browser.
        </p>
      </div>
    </div>
  )
}
