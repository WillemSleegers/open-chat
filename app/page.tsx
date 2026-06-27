"use client"

import { useState } from "react"
import { useModel } from "@/lib/useModel"
import { WelcomeScreen } from "@/components/WelcomeScreen"
import { LoadingScreen } from "@/components/LoadingScreen"
import { Header } from "@/components/Header"
import { RawView } from "@/components/RawView"
import { PolishedView } from "@/components/PolishedView"
import { ChatInput } from "@/components/ChatInput"
import { SettingsPanel } from "@/components/SettingsPanel"

type View = "raw" | "polished"

export default function Home() {
  const {
    status,
    modelDevice,
    loadingProgress,
    messages,
    isGenerating,
    currentRawStream,
    currentPromptString,
    systemPrompt,
    enableThinking,
    sendMessage,
    updateSystemPrompt,
    updateEnableThinking,
    newConversation,
    loadModel,
  } = useModel()

  const [view, setView] = useState<View>("raw")
  const [settingsOpen, setSettingsOpen] = useState(false)

  if (status === "idle") {
    return <WelcomeScreen onLoadModel={loadModel} />
  }

  if (status === "loading") {
    return <LoadingScreen progress={loadingProgress} />
  }

  if (status === "error") {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-sm text-destructive">
          Failed to load model. Check the console for details.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-screen max-w-2xl flex-col px-4">
      <Header
        view={view}
        onViewChange={setView}
        onSettingsOpen={() => setSettingsOpen(true)}
        onNewConversation={newConversation}
        isGenerating={isGenerating}
      />

      <main className="min-h-0 flex-1 overflow-y-auto">
        {view === "raw" ? (
          <RawView
            messages={messages}
            currentPromptString={currentPromptString}
            currentRawStream={currentRawStream}
            isGenerating={isGenerating}
          />
        ) : (
          <PolishedView
            messages={messages}
            isGenerating={isGenerating}
            currentRawStream={currentRawStream}
            enableThinking={enableThinking}
          />
        )}
      </main>

      <ChatInput
        onSend={sendMessage}
        disabled={isGenerating}
        enableThinking={enableThinking}
        onEnableThinkingChange={updateEnableThinking}
      />

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        systemPrompt={systemPrompt}
        onSystemPromptChange={updateSystemPrompt}
        modelDevice={modelDevice}
      />
    </div>
  )
}
