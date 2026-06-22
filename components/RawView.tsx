'use client';

import { useEffect, useRef } from 'react';
import type { Message } from '@/lib/types';

type Props = {
  messages: Message[];
  currentPromptString: string;
  currentRawStream: string;
  isGenerating: boolean;
};

const NO_LIGATURES: React.CSSProperties = { fontVariantLigatures: 'none' };

function Exchange({
  promptString,
  rawOutput,
  isStreaming,
  showColors,
}: {
  promptString: string;
  rawOutput: string;
  isStreaming?: boolean;
  showColors: boolean;
}) {
  return (
    <pre className="whitespace-pre-wrap wrap-break-word border-b border-zinc-800 pb-6 text-sm last:border-none" style={NO_LIGATURES}>
      <span className={showColors ? 'text-zinc-300' : 'text-zinc-400'}>{promptString}</span>
      <span className={showColors ? 'text-emerald-400' : 'text-zinc-400'}>{rawOutput}</span>
      {isStreaming && <span className="animate-pulse text-zinc-500">▌</span>}
    </pre>
  );
}

export function RawView({ messages, currentPromptString, currentRawStream, isGenerating, showColors }: Props & { showColors: boolean }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const exchanges = messages
    .filter((m) => m.role === 'assistant')
    .map((m, i) => ({ index: i, promptString: m.promptString, rawOutput: m.rawOutput }));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [exchanges.length, currentRawStream]);

  const isEmpty = exchanges.length === 0 && !isGenerating;

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-950 font-mono">
      <div className="p-4">
        {isEmpty ? (
          <div className="flex h-full items-center justify-center pt-20">
            <p className="text-sm text-zinc-600">
              Send a message to see the raw model I/O
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {exchanges.map((ex) => (
              <Exchange
                key={ex.index}
                promptString={ex.promptString}
                rawOutput={ex.rawOutput}
                showColors={showColors}
              />
            ))}

            {isGenerating && currentPromptString && (
              <Exchange
                promptString={currentPromptString}
                rawOutput={currentRawStream}
                isStreaming
                showColors={showColors}
              />
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
