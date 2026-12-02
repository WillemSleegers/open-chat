// The models offered on the welcome screen. Add an entry here to make another
// ONNX model selectable — nothing else needs to change, as long as the repo
// publishes both a q4f16 and a q8 build (see the dtype choice in the worker).
export type ModelOption = {
  id: string
  name: string
  // Approximate first-load download, which differs per backend because the
  // worker picks q4f16 on WebGPU and the larger q8 build on the WASM fallback.
  webgpuSize: string
  wasmSize: string
  // One line on what this model is good for, shown under the dropdown.
  blurb: string
}

export const MODELS: ModelOption[] = [
  {
    id: "onnx-community/gemma-3-270m-it-ONNX",
    name: "Gemma 3 270M",
    webgpuSize: "~290 MB",
    wasmSize: "~570 MB",
    blurb: "Smallest and fastest. Fine for short replies, but easily confused.",
  },
  {
    id: "onnx-community/Qwen3-0.6B-ONNX",
    name: "Qwen3 0.6B",
    webgpuSize: "~580 MB",
    wasmSize: "~630 MB",
    blurb: "Small but noticeably sharper, and the only one here trained to think.",
  },
  {
    id: "onnx-community/gemma-3-1b-it-ONNX",
    name: "Gemma 3 1B",
    webgpuSize: "~780 MB",
    wasmSize: "~1.5 GB",
    blurb: "A step up in writing quality for a moderate download.",
  },
  {
    id: "onnx-community/Qwen3-1.7B-ONNX",
    name: "Qwen3 1.7B",
    webgpuSize: "~1.4 GB",
    wasmSize: "~1.75 GB",
    blurb: "The most capable of the four, and the slowest to download and run.",
  },
]

export const DEFAULT_MODEL_ID = MODELS[0].id

export function getModel(id: string): ModelOption {
  return MODELS.find((m) => m.id === id) ?? MODELS[0]
}
