/// <reference types="@webgpu/types" />
import { pipeline, env, TextStreamer } from "@huggingface/transformers"
import type { WorkerInMessage, WorkerOutMessage } from "../lib/types"

// The model to load — swap this to try a different ONNX model
const MODEL_ID = "onnx-community/gemma-4-E2B-it-ONNX"

env.allowLocalModels = false
env.allowRemoteModels = true

type Pipeline = Awaited<ReturnType<typeof pipeline>>
let generator: Pipeline | null = null
let activeDevice = "wasm"

function post(msg: WorkerOutMessage) {
  self.postMessage(msg)
}

async function checkWebGPU(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.gpu) return false
  try {
    const adapter = await navigator.gpu.requestAdapter()
    return !!adapter
  } catch {
    return false
  }
}

async function loadModel() {
  const hasGPU = await checkWebGPU()
  activeDevice = hasGPU ? "webgpu" : "wasm"

  try {
    generator = await pipeline("text-generation", MODEL_ID, {
      device: activeDevice as "webgpu" | "wasm",
      dtype: activeDevice === "webgpu" ? "q4f16" : "q8",
      progress_callback: (progress: Record<string, unknown>) => {
        if (progress.status === "progress") {
          post({
            type: "progress",
            file: String(progress.file ?? ""),
            progress: Number(progress.progress ?? 0),
            loaded: Number(progress.loaded ?? 0),
            total: Number(progress.total ?? 0),
          })
        }
      },
    })

    post({ type: "ready", device: activeDevice })
  } catch (err: unknown) {
    post({
      type: "error",
      message: err instanceof Error ? err.message : String(err),
    })
  }
}

async function generate(
  messages: { role: "user" | "assistant" | "system"; content: string }[],
  systemPrompt: string,
  enableThinking: boolean,
) {
  if (!generator) {
    post({ type: "error", message: "Model not loaded" })
    return
  }

  const fullMessages = [
    { role: "system" as const, content: systemPrompt },
    ...messages,
  ]

  try {
    // Get the full formatted prompt string for the raw view
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokenizer = (generator as any).tokenizer
    const basePrompt: string = tokenizer.apply_chat_template(fullMessages, {
      tokenize: false,
      add_generation_prompt: true,
    })

    const promptString = enableThinking ? basePrompt + "<think>\n" : basePrompt

    post({ type: "prompt", promptString })

    let fullOutput = ""

    const streamer = new TextStreamer(tokenizer, {
      skip_prompt: true,
      skip_special_tokens: false,
      callback_function: (text: string) => {
        fullOutput += text
        post({ type: "token", token: text })
      },
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (generator as any)(promptString, {
      max_new_tokens: 512,
      streamer,
      do_sample: true,
      temperature: 0.7,
      top_p: 0.9,
    })

    // The TextStreamer consumes the EOS token as a stop signal without emitting it.
    // Append it explicitly so the raw view shows the complete model output.
    const eosToken = typeof tokenizer.eos_token === "string" ? tokenizer.eos_token : ""
    post({ type: "done", fullOutput: fullOutput + eosToken })
  } catch (err: unknown) {
    post({
      type: "error",
      message: err instanceof Error ? err.message : String(err),
    })
  }
}

self.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data
  if (msg.type === "load") {
    await loadModel()
  } else if (msg.type === "generate") {
    await generate(msg.messages, msg.systemPrompt, msg.enableThinking)
  }
}
