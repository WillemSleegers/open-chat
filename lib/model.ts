// The model to load — swap this to try a different ONNX model.
// Shared between the worker (which downloads it) and the UI (which names it
// on the welcome screen before the user consents to the download).
export const MODEL_ID = "onnx-community/gemma-4-E2B-it-ONNX"

// Human-friendly name and approximate download size shown on the welcome screen.
export const MODEL_NAME = "Gemma 4 E2B (instruction-tuned)"
export const MODEL_DOWNLOAD_SIZE = "~1–2 GB"
