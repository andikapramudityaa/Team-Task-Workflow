import Link from "next/link";
import { FolderKanban } from "lucide-react";

export default function ProjectNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-[28px] border border-border bg-card p-8 text-center shadow-xs">
      <span className="mx-auto flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground">
        <FolderKanban className="size-6" />
      </span>
      <h1 className="mt-5 font-serif text-2xl font-bold tracking-[-0.02em] text-foreground">
        Project not found
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This project does not exist or belongs to a different workspace.
      </p>
      <Link
        href="/projects"
        className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        Back to projects
      </Link>
    </div>
  );
}
