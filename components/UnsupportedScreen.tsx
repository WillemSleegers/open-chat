"use client"

import { MonitorX } from "lucide-react"

export function UnsupportedScreen() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-background px-8">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <MonitorX className="h-10 w-10 text-muted-foreground" />
        <h1 className="text-2xl font-semibold tracking-tight">
          This browser can&apos;t run Open Chat
        </h1>
        <p className="text-sm text-muted-foreground">
          Open Chat runs the model entirely on your device, which needs Web
          Workers and WebAssembly — and ideally WebGPU. Your current browser is
          missing what&apos;s required.
        </p>
        <p className="text-sm text-muted-foreground">
          Try a recent version of Chrome, Edge, or another Chromium-based
          desktop browser.
        </p>
      </div>
    </div>
  )
}
