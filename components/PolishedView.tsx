'use client';

import { useEffect, useRef } from 'react';
import type { Message } from '@/lib/types';

type Props = {
  messages: Message[];
  isGenerating: boolean;
  currentRawStream: string;
};

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[75%] rounded-2xl rounded-tr-sm bg-foreground px-4 py-2.5 text-sm text-background">
        {content}
      </div>
    </div>
  );
}

function AssistantBubble({ content, isStreaming }: { content: string; isStreaming?: boolean }) {
  return (
    <div className="flex justify-start">
      <div className="max-w-[75%] rounded-2xl rounded-tl-sm border bg-card px-4 py-2.5 text-sm text-card-foreground">
        {content}
        {isStreaming && <span className="ml-0.5 inline-block animate-pulse text-muted-foreground">▌</span>}
      </div>
    </div>
  );
}

export function PolishedView({ messages, isGenerating, currentRawStream }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, currentRawStream]);

  const isEmpty = messages.length === 0 && !isGenerating;

  // Strip special tokens for the streaming preview.
  // The trailing replace handles partial tokens that haven't finished streaming yet (e.g. "<end_of").
  const streamingPreview = currentRawStream
    .replace(/<\|im_end\|>/g, '')
    .replace(/<\|im_start\|>/g, '')
    .replace(/<\|end_of_turn\|>/g, '')
    .replace(/<\|start_of_turn\|>/g, '')
    .replace(/<end_of_turn>/g, '')
    .replace(/<start_of_turn>/g, '')
    .replace(/<\/s>/g, '')
    .replace(/<s>/g, '')
    .replace(/<\|turn>/g, '')
    .replace(/<turn\|>/g, '')
    .replace(/<bos>/g, '')
    .replace(/<eos>/g, '')
    .replace(/<[^>]*$/, '')
    .trim();

  return (
    <div className="flex-1 overflow-y-auto bg-background p-4">
      {isEmpty ? (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">Start a conversation</p>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-3">
          {messages.map((msg, i) =>
            msg.role === 'user' ? (
              <UserBubble key={i} content={msg.content} />
            ) : (
              <AssistantBubble key={i} content={msg.content} />
            ),
          )}

          {isGenerating && (
            <>
              {/* The user message was already added to messages; show streaming assistant */}
              <AssistantBubble content={streamingPreview} isStreaming />
            </>
          )}
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
