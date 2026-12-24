import type { Metadata } from "next";
import { LayoutGrid, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Projects",
};

export default function ProjectsPage() {
  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em] text-foreground">
            Projects
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Plan, assign, and ship together.</p>
        </div>
        <Button
          type="button"
          disabled
          className="h-11 rounded-md px-4 text-[13px] font-semibold"
          title="Project creation arrives in Phase 2"
        >
          <Plus className="size-4" />
          New project
        </Button>
      </header>

      <section
        aria-label="Projects list"
        className="mt-8 rounded-[28px] border border-border bg-card p-6 shadow-xs lg:p-8"
      >
        <div className="mx-auto flex max-w-md flex-col items-center rounded-[22px] bg-muted px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-[18px] bg-accent text-accent-foreground">
            <LayoutGrid className="size-6" />
          </span>
          <h2 className="mt-6 text-base font-semibold text-foreground">No projects yet</h2>
          <p className="mt-2 max-w-xs text-xs leading-[1.6] text-muted-foreground">
            Your workspace, sign-in, and theme are ready. Project creation and boards land in the next
            build.
          </p>
        </div>
      </section>
    </div>
  );
}
