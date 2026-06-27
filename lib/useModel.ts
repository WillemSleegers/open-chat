'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message, ModelStatus, LoadingProgress, WorkerOutMessage } from './types';

export const DEFAULT_SYSTEM_PROMPT = 'You are a helpful assistant.';

const THINK_END = '<channel|>';

function extractThinking(raw: string): string {
  const end = raw.indexOf(THINK_END);
  return end !== -1 ? raw.slice(0, end).trim() : '';
}

function extractCleanContent(raw: string): string {
  const end = raw.indexOf(THINK_END);
  const afterThinking = end !== -1 ? raw.slice(end + THINK_END.length) : raw;
  return afterThinking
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
    .trim();
}

export function useModel() {
  const workerRef = useRef<Worker | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const systemPromptRef = useRef(DEFAULT_SYSTEM_PROMPT);
  const enableThinkingRef = useRef(false);
  const currentPromptStringRef = useRef('');

  const [status, setStatus] = useState<ModelStatus>('idle');
  const [modelDevice, setModelDevice] = useState<string>('');
  const [loadingProgress, setLoadingProgress] = useState<LoadingProgress>({
    file: '',
    progress: 0,
    loaded: 0,
    total: 0,
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [enableThinking, setEnableThinking] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentRawStream, setCurrentRawStream] = useState('');
  const [currentPromptString, setCurrentPromptString] = useState('');

  // Keep refs in sync with state so the worker message handler can read latest values
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { systemPromptRef.current = systemPrompt; }, [systemPrompt]);
  useEffect(() => { enableThinkingRef.current = enableThinking; }, [enableThinking]);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/model.worker.ts', import.meta.url));
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const data = event.data;

      switch (data.type) {
        case 'ready':
          setStatus('ready');
          setModelDevice(data.device);
          break;

        case 'progress':
          setStatus('loading');
          setLoadingProgress({
            file: data.file,
            progress: data.progress,
            loaded: data.loaded,
            total: data.total,
          });
          break;

        case 'prompt':
          currentPromptStringRef.current = data.promptString;
          setCurrentPromptString(data.promptString);
          setCurrentRawStream('');
          break;

        case 'token':
          setCurrentRawStream((prev) => prev + data.token);
          break;

        case 'done': {
          const clean = extractCleanContent(data.fullOutput);
          const thinking = extractThinking(data.fullOutput);
          const prompt = currentPromptStringRef.current;
          setMessages((prev) => {
            const updated = [
              ...prev,
              {
                role: 'assistant' as const,
                content: clean,
                thinking,
                rawOutput: data.fullOutput,
                promptString: prompt,
              },
            ];
            messagesRef.current = updated;
            return updated;
          });
          setCurrentRawStream('');
          setCurrentPromptString('');
          setIsGenerating(false);
          break;
        }

        case 'error':
          console.error('Worker error:', data.message);
          setStatus('error');
          setIsGenerating(false);
          break;
      }
    };

    return () => {
      worker.terminate();
    };
  }, []);

  const loadModel = useCallback(() => {
    if (!workerRef.current || status !== 'idle') return;
    setStatus('loading');
    workerRef.current.postMessage({ type: 'load' });
  }, [status]);

  const sendMessage = useCallback(
    (content: string) => {
      if (!workerRef.current || isGenerating || status !== 'ready') return;

      const userMessage: Message = {
        role: 'user',
        content,
        thinking: '',
        rawOutput: '',
        promptString: '',
      };

      const newMessages = [...messagesRef.current, userMessage];
      setMessages(newMessages);
      messagesRef.current = newMessages;

      setIsGenerating(true);

      workerRef.current.postMessage({
        type: 'generate',
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        systemPrompt: systemPromptRef.current,
        enableThinking: enableThinkingRef.current,
      });
    },
    [isGenerating, status],
  );

  const updateSystemPrompt = useCallback((value: string) => {
    setSystemPrompt(value);
    systemPromptRef.current = value;
  }, []);

  const updateEnableThinking = useCallback((value: boolean) => {
    setEnableThinking(value);
    enableThinkingRef.current = value;
  }, []);

  const newConversation = useCallback(() => {
    if (isGenerating) return;
    setMessages([]);
    messagesRef.current = [];
    setCurrentRawStream('');
    setCurrentPromptString('');
    currentPromptStringRef.current = '';
  }, [isGenerating]);

  return {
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
  };
}
