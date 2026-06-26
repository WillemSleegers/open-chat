"use client"

import { useRef, KeyboardEvent } from "react"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

type Props = {
  onSend: (message: string) => void
  disabled: boolean
  enableThinking: boolean
  onEnableThinkingChange: (value: boolean) => void
}

export function ChatInput({
  onSend,
  disabled,
  enableThinking,
  onEnableThinkingChange,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function handleSend() {
    const value = ref.current?.value.trim()
    if (!value) return
    onSend(value)
    if (ref.current) ref.current.value = ""
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="fixed bottom-6 left-0 right-0 z-50 px-4">
      <div className="h-30 mx-auto flex max-w-2xl flex-col rounded-2xl border bg-background/95 p-2 gap-1 shadow-lg backdrop-blur-sm">
        <Textarea
          ref={ref}
          placeholder="Message… (Enter to send, Shift+Enter for newline)"
          className="border-0 shadow-none focus-visible:ring-0 bg-transparent resize-none min-h-11 h-full"
          disabled={disabled}
          onKeyDown={handleKeyDown}
          rows={1}
        />
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            <Switch
              id="thinking"
              checked={enableThinking}
              onCheckedChange={onEnableThinkingChange}
              disabled={disabled}
            />
            <Label
              htmlFor="thinking"
              className="cursor-pointer text-xs text-muted-foreground"
            >
              Thinking
            </Label>
          </div>
          <Button
            size="icon"
            onClick={handleSend}
            disabled={disabled}
            className="h-8 w-8"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
