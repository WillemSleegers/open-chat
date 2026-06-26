"use client"

import { Settings, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type View = "raw" | "polished"

type Props = {
  view: View
  onViewChange: (view: View) => void
  onSettingsOpen: () => void
  onNewConversation: () => void
  isGenerating: boolean
}

export function Header({
  view,
  onViewChange,
  onSettingsOpen,
  onNewConversation,
  isGenerating,
}: Props) {
  return (
    <header className="fixed top-6 left-0 right-0 z-50 px-4">
      <div className="mx-auto flex h-12 max-w-2xl items-center justify-between rounded-2xl border bg-background/95 px-4 shadow-lg backdrop-blur-sm">
        <span className="font-semibold tracking-tight">Open Chat</span>

        <Tabs value={view} onValueChange={(v) => onViewChange(v as View)}>
          <TabsList>
            <TabsTrigger value="raw">Raw view</TabsTrigger>
            <TabsTrigger value="polished">Polished view</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onNewConversation}
            disabled={isGenerating}
            title="Reset conversation"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onSettingsOpen}
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
