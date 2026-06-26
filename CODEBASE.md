# Open Chat — Codebase Guide

This document walks through the codebase chronologically: what happens first when you open the app, and how each piece connects. Read this top to bottom.

---

## File Map

```
open-chat/
├── app/
│   ├── layout.tsx          # HTML shell, fonts
│   ├── page.tsx            # App root — renders everything, owns layout state
│   └── globals.css         # Colors, spacing, dark/light mode tokens
├── components/
│   ├── Header.tsx          # Top bar: title, Raw/Polished toggle, buttons
│   ├── LoadingScreen.tsx   # Shown while model downloads
│   ├── ChatInput.tsx       # Textarea + send button at bottom
│   ├── RawView.tsx         # Monospace view: full prompt + raw token stream
│   ├── PolishedView.tsx    # Chat bubble view: clean user/assistant messages
│   ├── SettingsPanel.tsx   # Slide-out panel: system prompt, thinking toggle
│   └── ui/                 # Generic UI primitives (button, textarea, etc.)
├── lib/
│   ├── types.ts            # TypeScript type definitions
│   ├── useModel.ts         # Core hook: manages the worker, all app state
│   └── utils.ts            # cn() helper for Tailwind class merging
└── workers/
    └── model.worker.ts     # Runs in a Web Worker: downloads model, streams tokens
```

---

## Step 1 — Browser loads the page

**Files: `app/layout.tsx` → `app/page.tsx`**

Next.js starts with `layout.tsx`. It sets up the HTML skeleton, loads the Geist fonts, and passes control to `page.tsx`.

`page.tsx` is the root component of the actual app. It is marked `'use client'`, meaning it runs in the browser (not on a server). Everything visible in the app lives here or is rendered from here.

The first thing it does is call `useModel()`.

---

## Step 2 — The hook initializes

**File: `lib/useModel.ts`**

`useModel` is the brain of the app. It owns all the important state and is the only place that talks to the model worker. When it first runs, it:

1. Creates a Web Worker (a background thread) from `model.worker.ts`
2. Sets up a message listener to receive results from the worker
3. Posts a `{ type: 'load' }` message to tell the worker to start downloading the model

State it manages:

| State | What it tracks |
|---|---|
| `status` | `'idle'` → `'loading'` → `'ready'` (or `'error'`) |
| `modelDevice` | `'webgpu'` or `'wasm'` — what the model runs on |
| `loadingProgress` | File name + % downloaded |
| `messages` | The full conversation history |
| `isGenerating` | Whether the model is currently writing a response |
| `currentRawStream` | The response text as it's being streamed, token by token |
| `currentPromptString` | The exact formatted string that was sent into the model |
| `systemPrompt` | The system instruction configured in Settings |
| `enableThinking` | Whether thinking mode is on |

**One subtle thing:** `useModel` keeps both state variables (for rendering) *and* refs (e.g. `messagesRef`, `systemPromptRef`). The refs are kept in sync with state and are used inside the worker message callback so it always reads the latest values without stale closures.

---

## Step 3 — Model downloads

**File: `workers/model.worker.ts`**

The worker runs on a separate thread. It imports Transformers.js (a browser port of HuggingFace) and downloads the Gemma 4 E2B ONNX model (~750MB on first load; cached by the browser after that).

During download the worker sends progress events back:
```
{ type: 'progress', file, progress, loaded, total }
```

Back in `useModel`, these update `loadingProgress`, which feeds the `LoadingScreen` component.

When the model is fully loaded:
```
{ type: 'ready', device }
```

`useModel` sets `status = 'ready'` and `modelDevice = device`. The loading screen disappears and the main UI renders.

**Why a Web Worker?** Model inference is computationally heavy. Running it on the main thread would freeze the UI. The worker keeps the browser responsive while the model generates.

---

## Step 4 — Main UI renders

**File: `app/page.tsx`**

Once `status === 'ready'`, `page.tsx` renders:

- `<Header>` — top bar
- `<RawView>` or `<PolishedView>` — the conversation area (whichever is toggled)
- `<ChatInput>` — the text input at the bottom
- `<SettingsPanel>` — the slide-out settings sheet (hidden until opened)

`page.tsx` owns two local state variables: `view` (`'raw'` or `'polished'`) and `settingsOpen` (`boolean`). Everything else comes from `useModel`.

---

## Step 5 — User sends a message

**Files: `components/ChatInput.tsx` → `lib/useModel.ts`**

When the user types and hits Enter (or clicks Send), `ChatInput` calls the `onSend` prop with the text. This triggers `useModel.sendMessage()`, which:

1. Constructs a `Message` object: `{ role: 'user', content: text }`
2. Adds it to `messages` state (so it immediately appears in the view)
3. Posts a `generate` message to the worker:
   ```
   { type: 'generate', messages, systemPrompt, enableThinking }
   ```
4. Sets `isGenerating = true` (disables the input field)

---

## Step 6 — Worker formats the prompt and runs inference

**File: `workers/model.worker.ts`**

The worker receives the `generate` message. It:

1. Runs `tokenizer.apply_chat_template()` to convert the conversation history into the exact string format the model expects (including system prompt, all prior turns, and the new user message)
2. If thinking mode is on, appends `<think>\n` to nudge the model into its thinking mode
3. Posts the formatted string back to the main thread:
   ```
   { type: 'prompt', promptString }
   ```
   (This is what appears at the top of each exchange in Raw view)
4. Calls the model's generator with a `TextStreamer` callback
5. For each token the model produces, the streamer fires and the worker posts:
   ```
   { type: 'token', token }
   ```

---

## Step 7 — Tokens stream into the UI

**File: `lib/useModel.ts` → `components/RawView.tsx` + `components/PolishedView.tsx`**

Back in `useModel`, each `token` message appends the token to `currentRawStream`. Because this is React state, each append triggers a re-render, and both views update in real time.

- **RawView** shows `currentRawStream` directly — raw model output including any special tokens or `<think>` blocks
- **PolishedView** strips the formatting tokens and shows a live preview of the assistant's response as it grows

---

## Step 8 — Generation finishes

**File: `lib/useModel.ts`**

When the model finishes, the worker sends:
```
{ type: 'done', fullOutput }
```

`useModel` then:
1. Extracts the **thinking** content — text between `<think>` and a closing marker — using a regex
2. Extracts the **clean content** — strips all model format tokens (`<|im_start|>`, `</s>`, etc.)
3. Builds a complete `Message` object: `{ role: 'assistant', content, thinking, rawOutput, promptString }`
4. Adds it to `messages` — this replaces the live stream and commits the full response
5. Resets `currentRawStream` and `isGenerating = false` — input re-enables

---

## Step 9 — Multi-turn conversation

Each time the user sends another message, the worker receives the full `messages` array and formats all previous turns into the prompt. The model sees the entire conversation history every time. The assistant's `content` field (cleaned text) is what gets included in subsequent prompts, not the raw output.

---

## Step 10 — Settings

**File: `components/SettingsPanel.tsx` → `lib/useModel.ts`**

The gear icon opens the settings panel. Two controls:

- **System prompt** — a textarea. Changes call `updateSystemPrompt()` in `useModel`, updating state + ref. Takes effect on the next message sent.
- **Thinking mode** — a toggle. Calls `updateEnableThinking()`. When on, the worker appends `<think>\n` to the prompt and `useModel` extracts the thinking block from the output. PolishedView renders it as a collapsible section.

---

## Step 11 — Raw vs Polished view

**Files: `components/Header.tsx`, `components/RawView.tsx`, `components/PolishedView.tsx`**

The toggle in the header just sets `view` in `page.tsx`. Both components receive the same `messages` array and `currentRawStream` — they're just different presentations of the same data.

- **RawView** is a monospace, unfiltered log. It shows the full prompt string and every token exactly as the model produced them.
- **PolishedView** shows chat bubbles with clean text, user on the right, assistant on the left, thinking in a collapsible block.

---

## Step 12 — New conversation

Clicking the refresh icon in the header calls `useModel.newConversation()`, which clears `messages`, `currentRawStream`, and `currentPromptString`. The worker and model stay loaded — you're just clearing the conversation history.

---

## Type definitions reference

**File: `lib/types.ts`**

```ts
type Message = {
  role: 'user' | 'assistant'
  content: string       // clean text shown in PolishedView
  thinking?: string     // extracted think block, if any
  rawOutput?: string    // full unprocessed model output
  promptString?: string // the formatted prompt sent to the model
}

type ModelStatus = 'idle' | 'loading' | 'ready' | 'error'

// Messages sent TO the worker
type WorkerInMessage = { type: 'load' } | { type: 'generate', messages, systemPrompt, enableThinking }

// Messages FROM the worker
type WorkerOutMessage =
  | { type: 'ready', device }
  | { type: 'progress', file, progress, loaded, total }
  | { type: 'prompt', promptString }
  | { type: 'token', token }
  | { type: 'done', fullOutput }
  | { type: 'error', error }
```

---

## Summary of data flow

```
User types
  ↓ ChatInput.onSend
  ↓ useModel.sendMessage()
  ↓ postMessage → worker
  ↓ model generates tokens
  ↓ postMessage → useModel (one per token)
  ↓ currentRawStream grows
  ↓ RawView / PolishedView re-render
  ↓ done → message committed to messages[]
  ↓ ChatInput re-enabled
```
