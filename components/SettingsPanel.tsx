'use client';

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_SYSTEM_PROMPT } from '@/lib/useModel';

type Props = {
  open: boolean;
  onClose: () => void;
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
  modelDevice: string;
  showRawColors: boolean;
  onShowRawColorsChange: (value: boolean) => void;
  enableThinking: boolean;
  onEnableThinkingChange: (value: boolean) => void;
};

const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct-ONNX';

export function SettingsPanel({
  open,
  onClose,
  systemPrompt,
  onSystemPromptChange,
  modelDevice,
  showRawColors,
  onShowRawColorsChange,
  enableThinking,
  onEnableThinkingChange,
}: Props) {
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex flex-col gap-6 overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
        </SheetHeader>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">System prompt</label>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => onSystemPromptChange(DEFAULT_SYSTEM_PROMPT)}
            >
              Reset
            </Button>
          </div>
          <Textarea
            value={systemPrompt}
            onChange={(e) => onSystemPromptChange(e.target.value)}
            className="min-h-32 resize-y font-mono text-xs"
          />
          <p className="text-xs text-muted-foreground">
            Changes take effect on the next message.
          </p>
        </section>

        <section className="space-y-3">
          <p className="text-sm font-medium">Generation</p>
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-muted-foreground">Thinking mode</label>
              <p className="text-xs text-muted-foreground/60">Extended reasoning before responding</p>
            </div>
            <Switch checked={enableThinking} onCheckedChange={onEnableThinkingChange} />
          </div>
        </section>

        <section className="space-y-3">
          <p className="text-sm font-medium">Raw view</p>
          <div className="flex items-center justify-between">
            <label className="text-sm text-muted-foreground">Color-code input / output</label>
            <Switch checked={showRawColors} onCheckedChange={onShowRawColorsChange} />
          </div>
        </section>

        <section className="space-y-2 rounded-lg border p-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Model info
          </p>
          <dl className="space-y-1 font-mono text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Model</dt>
              <dd className="text-right">{MODEL_ID.split('/').pop()}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Quantization</dt>
              <dd>{modelDevice === 'webgpu' ? 'q4f16' : 'q8'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Backend</dt>
              <dd className={modelDevice === 'webgpu' ? 'text-emerald-500' : ''}>
                {modelDevice === 'webgpu' ? 'WebGPU' : modelDevice === 'wasm' ? 'WASM' : '—'}
              </dd>
            </div>
          </dl>
        </section>
      </SheetContent>
    </Sheet>
  );
}
