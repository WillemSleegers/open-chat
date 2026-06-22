export type Message = {
  role: 'user' | 'assistant';
  content: string;
  thinking: string;
  rawOutput: string;
  promptString: string;
};

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export type LoadingProgress = {
  file: string;
  progress: number;
  loaded: number;
  total: number;
};

export type WorkerInMessage =
  | { type: 'load' }
  | {
      type: 'generate';
      messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
      systemPrompt: string;
      enableThinking: boolean;
    };

export type WorkerOutMessage =
  | { type: 'ready'; device: string }
  | { type: 'progress'; file: string; progress: number; loaded: number; total: number }
  | { type: 'prompt'; promptString: string }
  | { type: 'token'; token: string }
  | { type: 'done'; fullOutput: string }
  | { type: 'error'; message: string };
