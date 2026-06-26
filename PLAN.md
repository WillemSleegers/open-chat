# Open Chat — Build Plan

## Concept

A Next.js web app that shows the truly raw string going into and coming out of a local AI model, with a toggle to flip to a polished chat view. Educational, honest, no decoration.

---

## Stack

- **Next.js 14** (App Router)
- **React** + **TypeScript**
- **shadcn/ui** + **Tailwind CSS**
- **Transformers.js v4** — Gemma 4 E2B ONNX, q4f16, WebGPU
- **Web Worker** — model runs off main thread so UI stays responsive
- **Vercel** — deployment

---

## Project structure

```
open-chat/
├── app/
│   ├── page.tsx              # Entry point, loading vs main screen
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── LoadingScreen.tsx     # Download progress
│   ├── RawView.tsx           # Streaming raw prompt + output
│   ├── PolishedView.tsx      # Chat bubble UI
│   ├── ChatInput.tsx         # Input box, send button
│   ├── SettingsPanel.tsx     # Sheet with editable system prompt
│   └── Header.tsx            # Title, toggle, settings gear
├── workers/
│   └── model.worker.ts       # Transformers.js lives here
├── lib/
│   ├── useModel.ts           # Hook — loads worker, manages state
│   └── types.ts              # Shared types
└── next.config.js            # Worker + Transformers.js tweaks
```

---

## Screens & flow

### 1. Loading screen

- Full page, centered
- Progress bar (shadcn) showing download % and current file
- Text: "Downloading the AI to your browser. This only happens once."
- On completion, fades into main screen
- Subsequent visits skip this (browser cache)

### 2. Main screen

**Header**

- "Open Chat" wordmark left
- Raw / Polished toggle (shadcn Switch or Button group) center
- Settings gear icon right

**Body — Raw view (default)**

- Monospace font, dark background
- On send: the full formatted prompt string appears immediately (this is what goes into the model — chat template tokens, `<start_of_turn>`, system prompt, full history, current message, all of it)
- Then a separator
- Then the model's raw output streams in token by token beneath it — including `<thinking>` tags, stop tokens, everything unfiltered

**Body — Polished view**

- Clean white/neutral background
- Full conversation as alternating chat bubbles (user right, assistant left)
- Only the final extracted response text, no tags or tokens
- Generation still runs in background if toggled mid-stream

**Input area (fixed bottom)**

- Textarea + Send button
- Disabled during generation
- Send via Enter (Shift+Enter for newline)

### 3. Settings panel

- shadcn Sheet sliding in from the right
- Editable system prompt textarea with a "Reset to default" button
- Read-only model info: name, size, quantization, WebGPU status

---

## Data flow

```
User sends message
       ↓
useModel hook formats full conversation into prompt string
       ↓
Sends to Web Worker via postMessage
       ↓
Worker runs Transformers.js inference, streams tokens back
       ↓
Main thread receives tokens, appends to raw stream state
       ↓
RawView renders raw stream
PolishedView extracts clean response, renders bubbles
```

---

## Conversation state

```ts
type Message = {
  role: "user" | "assistant"
  content: string // clean text only
  rawOutput: string // full unfiltered token stream
  promptString: string // the full input string sent to model
}

type ConversationState = {
  messages: Message[]
  systemPrompt: string
  isGenerating: boolean
  currentRawStream: string
}
```

---

## Build order

1. Next.js + shadcn + Tailwind scaffold
2. next.config.js tweaks for Transformers.js + Web Worker
3. Web Worker with Gemma 4 E2B loading + streaming inference
4. Loading screen with real download progress
5. Raw view — show prompt string + stream output
6. Input box + send flow end to end
7. Polished view + toggle
8. Multi-turn conversation state
9. Settings panel + editable system prompt
10. Deploy to Vercel
