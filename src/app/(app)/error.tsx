"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-[28px] border border-border bg-card p-8 text-center shadow-xs">
      <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground">
        <RotateCcw className="size-6" />
      </span>
      <h1 className="mt-5 font-serif text-2xl font-bold tracking-[-0.02em] text-foreground">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The workspace could not load this view. Try again; your data is safe.
      </p>
      <Button
        type="button"
        onClick={() => reset()}
        className="mt-6 h-11 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
      >
        Try again
      </Button>
    </div>
  );
}
