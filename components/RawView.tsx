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
}: {
  promptString: string;
  rawOutput: string;
  isStreaming?: boolean;
}) {
  return (
    <pre className="whitespace-pre-wrap wrap-break-word border-b border-zinc-200 pb-6 text-sm last:border-none" style={NO_LIGATURES}>
      <span className="text-zinc-800">{promptString}</span>
      <span className="text-zinc-800">{rawOutput}</span>
      {isStreaming && <span className="animate-pulse text-zinc-400">▌</span>}
    </pre>
  );
}

export function RawView({ messages, currentPromptString, currentRawStream, isGenerating }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const exchanges = messages
    .filter((m) => m.role === 'assistant')
    .map((m, i) => ({ index: i, promptString: m.promptString, rawOutput: m.rawOutput }));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [exchanges.length, currentRawStream]);

  const isEmpty = exchanges.length === 0 && !isGenerating;

  return (
    <div className="flex-1 overflow-y-auto bg-white font-mono">
      <div className="p-4 pt-28 pb-28">
        {isEmpty ? (
          <div className="flex h-full items-center justify-center pt-20">
            <p className="text-sm text-zinc-400">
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
              />
            ))}

            {isGenerating && currentPromptString && (
              <Exchange
                promptString={currentPromptString}
                rawOutput={currentRawStream}
                isStreaming
              />
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
