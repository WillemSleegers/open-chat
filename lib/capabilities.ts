"use client"

// What the browser/device can do, checked before we offer to download the
// model. Used by the welcome screen to warn about slow or unsupported setups.
export type Capabilities = {
  // Hard requirements for the app to run at all (Web Worker + WebAssembly).
  supported: boolean
  // WebGPU is available, so inference runs on the fast path. Without it we
  // fall back to a (much) slower wasm backend.
  webgpu: boolean
  // The browser is unlikely to be able to cache the model, so it will be
  // re-downloaded on every visit (e.g. private browsing, tight quota).
  mayNotCache: boolean
}

// The model download is ~1–2 GB; if the storage quota is smaller than this the
// browser can't keep it cached between visits.
const MODEL_CACHE_BYTES = 2_000_000_000

export async function detectCapabilities(): Promise<Capabilities> {
  const supported =
    typeof Worker !== "undefined" && typeof WebAssembly !== "undefined"

  let webgpu = false
  try {
    if (typeof navigator !== "undefined" && navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter()
      webgpu = !!adapter
    }
  } catch {
    webgpu = false
  }

  let mayNotCache = false
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      const { quota } = await navigator.storage.estimate()
      if (typeof quota === "number" && quota < MODEL_CACHE_BYTES) {
        mayNotCache = true
      }
    }
  } catch {
    // Storage estimate unavailable — assume caching is fine.
  }

  return { supported, webgpu, mayNotCache }
}
