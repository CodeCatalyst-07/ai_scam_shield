"use client";

import type { Copy } from "@/content/en";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SpinnerIcon } from "@/components/ui/Icons";

export interface LoadingCardProps {
  copy: Copy;
  onCancel: () => void;
}

export function LoadingCard({ copy, onCancel }: LoadingCardProps) {
  return (
    <Card role="status" aria-live="polite" className="max-w-[680px]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-muted text-primary">
          <SpinnerIcon className="h-6 w-6 animate-spin motion-reduce:animate-none" />
        </div>
        <div className="space-y-1 flex-1">
          <h2 className="text-[1.2rem] font-bold text-text">{copy.loading.heading}</h2>
          <p className="text-[0.95rem] text-text-secondary">{copy.loading.body}</p>
        </div>
        <Button variant="secondary" size="md" onClick={onCancel} className="shrink-0">
          {copy.loading.cancelButton}
        </Button>
      </div>
    </Card>
  );
}
