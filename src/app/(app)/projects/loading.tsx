import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectsLoading() {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Skeleton className="h-8 w-36 rounded-md" />
          <Skeleton className="mt-3 h-4 w-56 rounded-full" />
        </div>
        <Skeleton className="h-11 w-32 rounded-md" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-[24px] border border-border bg-card p-6 shadow-xs">
            <Skeleton className="size-11 rounded-[14px]" />
            <Skeleton className="mt-5 h-5 w-40 rounded-md" />
            <Skeleton className="mt-3 h-4 w-full rounded-full" />
            <Skeleton className="mt-2 h-4 w-4/5 rounded-full" />
            <div className="mt-8 flex items-center justify-between">
              <Skeleton className="h-3 w-28 rounded-full" />
              <Skeleton className="h-3 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
