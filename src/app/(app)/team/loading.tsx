import { Skeleton } from "@/components/ui/skeleton";

export default function TeamLoading() {
  return (
    <div>
      <Skeleton className="h-8 w-28 rounded-md" />
      <Skeleton className="mt-3 h-4 w-64 rounded-full" />
      <div className="mt-8 rounded-[28px] border border-border bg-card p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <Skeleton className="size-11 rounded-[14px]" />
          <div className="flex-1">
            <Skeleton className="h-5 w-36 rounded-md" />
            <Skeleton className="mt-2 h-3 w-72 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-5 h-11 w-full rounded-md" />
      </div>
      <div className="mt-5 rounded-[28px] border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-24 rounded-md" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="mt-6 space-y-5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-40 rounded-full" />
                <Skeleton className="mt-2 h-3 w-52 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
