"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertState = { error?: string; ok?: boolean } | undefined;

export function DismissibleAlert({
  alert,
  className,
}: {
  alert: AlertState;
  className?: string;
}) {
  const [dismissed, setDismissed] = useState<AlertState>(undefined);

  if (!alert?.error || dismissed === alert) return null;

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive-text/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive-text",
        className,
      )}
    >
      <span className="min-w-0 flex-1">{alert.error}</span>
      <button
        type="button"
        onClick={() => setDismissed(alert)}
        aria-label="Dismiss alert"
        title="Dismiss alert"
        className="-mr-1 inline-flex size-5 shrink-0 items-center justify-center rounded-full text-destructive-text/80 transition-colors hover:bg-destructive/15 hover:text-destructive-text focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
