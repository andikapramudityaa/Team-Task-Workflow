import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-border bg-card p-8 text-center shadow-xs">
        <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground">
          <Compass className="size-6" />
        </span>
        <p className="mt-5 font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
          404
        </p>
        <h1 className="mt-2 font-serif text-2xl font-bold tracking-[-0.02em] text-foreground">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The page you are looking for does not exist or has moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          Back to workspace
        </Link>
      </div>
    </main>
  );
}
