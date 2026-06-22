'use client';

import { useState } from 'react';
import { useModel } from '@/lib/useModel';
import { LoadingScreen } from '@/components/LoadingScreen';
import { Header } from '@/components/Header';
import { RawView } from '@/components/RawView';
import { PolishedView } from '@/components/PolishedView';
import { ChatInput } from '@/components/ChatInput';
import { SettingsPanel } from '@/components/SettingsPanel';

type View = 'raw' | 'polished';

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
  } = useModel();

  const [view, setView] = useState<View>('raw');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showRawColors, setShowRawColors] = useState(true);

  if (status === 'idle' || status === 'loading') {
    return <LoadingScreen progress={loadingProgress} />;
  }

  if (status === 'error') {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-sm text-destructive">
          Failed to load model. Check the console for details.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <Header
        view={view}
        onViewChange={setView}
        onSettingsOpen={() => setSettingsOpen(true)}
        onNewConversation={newConversation}
        isGenerating={isGenerating}
      />

      {view === 'raw' ? (
        <RawView
          messages={messages}
          currentPromptString={currentPromptString}
          currentRawStream={currentRawStream}
          isGenerating={isGenerating}
          showColors={showRawColors}
        />
      ) : (
        <PolishedView
          messages={messages}
          isGenerating={isGenerating}
          currentRawStream={currentRawStream}
          enableThinking={enableThinking}
        />
      )}

      <ChatInput onSend={sendMessage} disabled={isGenerating} />

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        systemPrompt={systemPrompt}
        onSystemPromptChange={updateSystemPrompt}
        modelDevice={modelDevice}
        showRawColors={showRawColors}
        onShowRawColorsChange={setShowRawColors}
        enableThinking={enableThinking}
        onEnableThinkingChange={updateEnableThinking}
      />
    </div>
  );
}
