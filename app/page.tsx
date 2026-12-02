"use client"

import { useState } from "react"
import { useModel } from "@/lib/useModel"
import { WelcomeScreen } from "@/components/WelcomeScreen"
import { LoadingScreen } from "@/components/LoadingScreen"
import { UnsupportedScreen } from "@/components/UnsupportedScreen"
import { ErrorScreen } from "@/components/ErrorScreen"
import { GenerationErrorBanner } from "@/components/GenerationErrorBanner"
import { Header } from "@/components/Header"
import { RawView } from "@/components/RawView"
import { PolishedView } from "@/components/PolishedView"
import { ChatInput } from "@/components/ChatInput"
import { SettingsPanel } from "@/components/SettingsPanel"

type View = "raw" | "polished"

export default function Home() {
  const {
    status,
    selectedModelId,
    loadedModelId,
    setSelectedModelId,
    modelDevice,
    loadingProgress,
    capabilities,
    loadError,
    generationError,
    messages,
    isGenerating,
    currentRawStream,
    currentPromptString,
    systemPrompt,
    enableThinking,
    sendMessage,
    retryGeneration,
    dismissGenerationError,
    updateSystemPrompt,
    updateEnableThinking,
    newConversation,
    loadModel,
  } = useModel()

  const [view, setView] = useState<View>("raw")
  const [settingsOpen, setSettingsOpen] = useState(false)

  if (status === "unsupported") {
    return <UnsupportedScreen />
  }

  if (status === "idle") {
    // Hold the screen blank until the capability check resolves so we don't
    // flash the welcome screen before deciding it's unsupported.
    if (!capabilities) return <div className="h-screen bg-background" />
    return (
      <WelcomeScreen
        onLoadModel={loadModel}
        capabilities={capabilities}
        selectedModelId={selectedModelId}
        onSelectModel={setSelectedModelId}
      />
    )
  }

  if (status === "loading") {
    return <LoadingScreen progress={loadingProgress} />
  }

  if (status === "error") {
    return (
      <ErrorScreen
        error={loadError ?? { kind: "unknown", message: "Unknown error" }}
        onRetry={loadModel}
      />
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

      {generationError && (
        <GenerationErrorBanner
          error={generationError}
          onRetry={retryGeneration}
          onDismiss={dismissGenerationError}
          disabled={isGenerating}
        />
      )}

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
        modelId={loadedModelId}
      />
    </div>
  )
}
