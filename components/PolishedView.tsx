'use client';

import { useState, useEffect, useRef } from 'react';
import type { Message } from '@/lib/types';

type Props = {
  messages: Message[];
  isGenerating: boolean;
  currentRawStream: string;
  enableThinking: boolean;
};

function ThinkingBlock({ content, isStreaming }: { content: string; isStreaming?: boolean }) {
  const [open, setOpen] = useState(!!isStreaming);

  return (
    <div className="text-xs">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className={isStreaming ? 'animate-pulse' : ''}>
          {isStreaming ? 'Thinking…' : 'Thought'}
        </span>
        <span className="text-[10px]">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <pre className="mt-1.5 max-h-48 overflow-y-auto rounded border bg-muted/40 p-2 text-muted-foreground whitespace-pre-wrap font-mono">
          {content}
        </pre>
      )}
    </div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[75%] rounded-2xl rounded-tr-sm bg-foreground px-4 py-2.5 text-sm text-background">
        {content}
      </div>
    </div>
  );
}

function AssistantBubble({
  content,
  thinking,
  isStreaming,
}: {
  content: string;
  thinking?: string;
  isStreaming?: boolean;
}) {
  return (
    <div className="flex justify-start">
      <div className="max-w-[75%] space-y-2">
        {thinking && <ThinkingBlock content={thinking} />}
        <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-2.5 text-sm text-card-foreground">
          {content}
          {isStreaming && <span className="ml-0.5 inline-block animate-pulse text-muted-foreground">▌</span>}
        </div>
      </div>
    </div>
  );
}

function stripTokens(raw: string): string {
  return raw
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
    .replace(/<[^>]*$/, '') // strip partial trailing token
    .trim();
}

export function PolishedView({ messages, isGenerating, currentRawStream, enableThinking }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll only when the user sends a message, not as tokens stream in.
  const userMessageCount = messages.filter((m) => m.role === 'user').length;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [userMessageCount]);

  const isEmpty = messages.length === 0 && !isGenerating;

  // <think> is in the prompt; Gemma 4 uses <channel|> to end thinking and start its response.
  const THINK_END = '<channel|>';
  const thinkEnd = enableThinking ? currentRawStream.indexOf(THINK_END) : -1;
  const isThinking = enableThinking && thinkEnd === -1 && currentRawStream.length > 0;
  const streamingThinking = enableThinking
    ? thinkEnd !== -1
      ? currentRawStream.slice(0, thinkEnd).trim()
      : currentRawStream.trim()
    : '';
  const streamingPreview = enableThinking
    ? thinkEnd !== -1
      ? stripTokens(currentRawStream.slice(thinkEnd + THINK_END.length))
      : ''
    : stripTokens(currentRawStream);

  return (
    <div className="flex min-h-full flex-col py-4">
      {isEmpty ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted-foreground">Start a conversation</p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg, i) =>
            msg.role === 'user' ? (
              <UserBubble key={i} content={msg.content} />
            ) : (
              <AssistantBubble key={i} content={msg.content} thinking={msg.thinking || undefined} />
            ),
          )}

          {isGenerating && (
            <div className="flex justify-start">
              <div className="max-w-[75%] space-y-2">
                {streamingThinking && (
                  <ThinkingBlock content={streamingThinking} isStreaming={isThinking} />
                )}
                {!isThinking && (
                  <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-2.5 text-sm text-card-foreground">
                    {streamingPreview}
                    <span className="ml-0.5 inline-block animate-pulse text-muted-foreground">▌</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
