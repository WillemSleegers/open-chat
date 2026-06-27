import type { AppError, ErrorKind } from "./types"

// Best-effort classification of an error thrown while loading or running the
// model, so the UI can show something more useful than the raw message.
export function classifyError(err: unknown): AppError {
  const message = err instanceof Error ? err.message : String(err)
  const lower = message.toLowerCase()

  let kind: ErrorKind = "unknown"
  if (
    lower.includes("out of memory") ||
    lower.includes("oom") ||
    lower.includes("allocation failed") ||
    lower.includes("cannot allocate") ||
    lower.includes("out of bounds memory") ||
    lower.includes("array buffer allocation")
  ) {
    kind = "oom"
  } else if (
    lower.includes("fetch") ||
    lower.includes("network") ||
    lower.includes("failed to load") ||
    lower.includes("could not locate") ||
    lower.includes("404") ||
    lower.includes("http")
  ) {
    kind = "network"
  }

  return { kind, message }
}

type ErrorCopy = { title: string; description: string }

// Human-friendly title + description for an error, depending on whether it
// happened while loading the model or while generating a reply.
export function describeError(
  error: AppError,
  phase: "load" | "generate",
): ErrorCopy {
  if (phase === "load") {
    switch (error.kind) {
      case "network":
        return {
          title: "Couldn't download the model",
          description:
            "The download failed. Check your internet connection and try again. The model is hosted on Hugging Face, and some networks, VPNs, or browser extensions block it.",
        }
      case "oom":
        return {
          title: "Not enough memory to load the model",
          description:
            "This device ran out of memory while loading the model. Try closing other tabs and apps, or use a device with more RAM. Phones usually can't run a model this size.",
        }
      default:
        return {
          title: "Failed to load the model",
          description:
            "Something went wrong while loading the model. Try again, and check the browser console for details.",
        }
    }
  }

  switch (error.kind) {
    case "oom":
      return {
        title: "Ran out of memory",
        description:
          "The device ran out of memory while generating a reply. Try a shorter conversation, or reload and start fresh.",
      }
    case "network":
      return {
        title: "Network error",
        description:
          "A network error interrupted generation. Check your connection and try again.",
      }
    default:
      return {
        title: "Couldn't generate a reply",
        description:
          "Something went wrong while generating. You can retry, or start a new conversation.",
      }
  }
}
