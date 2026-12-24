import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectBoardLoading() {
  return (
    <div>
      <Skeleton className="h-4 w-40 rounded-full" />
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <Skeleton className="h-8 w-56 rounded-md" />
          <Skeleton className="mt-3 h-4 w-72 rounded-full" />
        </div>
        <Skeleton className="h-11 w-28 rounded-md" />
      </div>
      <div className="mt-6 flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, boardIndex) => (
          <div
            key={boardIndex}
            className="flex min-h-[560px] w-[300px] shrink-0 flex-col rounded-[24px] bg-muted p-2.5 sm:w-[328px]"
          >
            <Skeleton className="h-5 w-24 rounded-full" />
            <div className="mt-4 space-y-2.5">
              {Array.from({ length: boardIndex === 0 ? 3 : 2 }).map((__, cardIndex) => (
                <Skeleton key={cardIndex} className="h-[124px] w-full rounded-[18px]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
