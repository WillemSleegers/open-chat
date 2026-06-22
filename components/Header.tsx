'use client';

import { Settings, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

type View = 'raw' | 'polished';

type Props = {
  view: View;
  onViewChange: (view: View) => void;
  onSettingsOpen: () => void;
  onNewConversation: () => void;
  isGenerating: boolean;
};

export function Header({ view, onViewChange, onSettingsOpen, onNewConversation, isGenerating }: Props) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b bg-background px-4">
      <span className="font-semibold tracking-tight">Open Chat</span>

      <div className="flex items-center rounded-md border p-0.5 text-sm">
        <button
          onClick={() => onViewChange('raw')}
          className={`rounded px-3 py-1 font-mono text-xs transition-colors ${
            view === 'raw'
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Raw
        </button>
        <button
          onClick={() => onViewChange('polished')}
          className={`rounded px-3 py-1 text-xs transition-colors ${
            view === 'polished'
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Polished
        </button>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onNewConversation}
          disabled={isGenerating}
          title="New conversation"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onSettingsOpen}
          title="Settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
