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

  // Scroll only when a new message is sent (a fresh prompt arrives), not as
  // tokens stream in.
  useEffect(() => {
    if (currentPromptString) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentPromptString]);

  const isEmpty = exchanges.length === 0 && !isGenerating;

  return (
    <div className="flex min-h-full flex-col bg-white py-4 font-mono">
      {isEmpty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="max-w-sm text-center text-sm text-zinc-400">
            Send a message to see the exact text the model receives and
            generates, including the full prompt template and special tokens.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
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
  );
}
