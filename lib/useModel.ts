'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type {
  Message,
  ModelStatus,
  LoadingProgress,
  WorkerOutMessage,
  AppError,
} from './types';
import { detectCapabilities, type Capabilities } from './capabilities';
import { DEFAULT_MODEL_ID } from './model';

export const DEFAULT_SYSTEM_PROMPT = 'You are a helpful assistant.';

// Model families close their reasoning block differently: Qwen3 emits
// </think>, gpt-oss-style harmony formats emit <channel|>. Check for each so
// the polished view doesn't leak reasoning as message content.
const THINK_END_TOKENS = ['</think>', '<channel|>'];

function splitThinking(raw: string): { thinking: string; rest: string } {
  for (const token of THINK_END_TOKENS) {
    const end = raw.indexOf(token);
    if (end !== -1) {
      return {
        thinking: raw.slice(0, end).replace(/^\s*<think>/, '').trim(),
        rest: raw.slice(end + token.length),
      };
    }
  }
  return { thinking: '', rest: raw };
}

function extractThinking(raw: string): string {
  return splitThinking(raw).thinking;
}

function extractCleanContent(raw: string): string {
  return splitThinking(raw).rest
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
    .replace(/<think>/g, '')
    .replace(/<\/think>/g, '')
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

  const [selectedModelId, setSelectedModelId] = useState(DEFAULT_MODEL_ID);
  const [loadedModelId, setLoadedModelId] = useState(DEFAULT_MODEL_ID);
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
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [loadError, setLoadError] = useState<AppError | null>(null);
  const [generationError, setGenerationError] = useState<AppError | null>(null);

  // Keep refs in sync with state so the worker message handler can read latest values
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { systemPromptRef.current = systemPrompt; }, [systemPrompt]);
  useEffect(() => { enableThinkingRef.current = enableThinking; }, [enableThinking]);

  // Pre-flight capability check. If the browser can't run a worker + wasm at
  // all, surface that instead of letting the user start a doomed download.
  useEffect(() => {
    let cancelled = false;
    detectCapabilities().then((caps) => {
      if (cancelled) return;
      setCapabilities(caps);
      if (!caps.supported) setStatus('unsupported');
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
          console.error(`Worker error (${data.phase}):`, data.message);
          setIsGenerating(false);
          if (data.phase === 'generate') {
            // The model is still loaded, so keep the session and surface an
            // inline error the user can retry instead of blanking the whole app.
            setGenerationError({ kind: data.kind, message: data.message });
          } else {
            setLoadError({ kind: data.kind, message: data.message });
            setStatus('error');
          }
          break;
      }
    };

    return () => {
      worker.terminate();
    };
  }, []);

  const loadModel = useCallback(() => {
    // Allow starting from the welcome screen ('idle') or retrying after a
    // failed load ('error').
    if (!workerRef.current || (status !== 'idle' && status !== 'error')) return;
    setLoadError(null);
    setStatus('loading');
    setLoadedModelId(selectedModelId);
    workerRef.current.postMessage({ type: 'load', modelId: selectedModelId });
  }, [status, selectedModelId]);

  const runGenerate = useCallback((msgs: Message[]) => {
    if (!workerRef.current) return;
    setGenerationError(null);
    setIsGenerating(true);
    workerRef.current.postMessage({
      type: 'generate',
      messages: msgs.map((m) => ({ role: m.role, content: m.content })),
      systemPrompt: systemPromptRef.current,
      enableThinking: enableThinkingRef.current,
    });
  }, []);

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

      runGenerate(newMessages);
    },
    [isGenerating, status, runGenerate],
  );

  // Re-run generation for the last user turn after a generation error.
  const retryGeneration = useCallback(() => {
    if (isGenerating || status !== 'ready') return;
    const msgs = messagesRef.current;
    if (msgs.length === 0 || msgs[msgs.length - 1].role !== 'user') return;
    runGenerate(msgs);
  }, [isGenerating, status, runGenerate]);

  const dismissGenerationError = useCallback(() => {
    setGenerationError(null);
  }, []);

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
    setGenerationError(null);
  }, [isGenerating]);

  return {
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
  };
}
