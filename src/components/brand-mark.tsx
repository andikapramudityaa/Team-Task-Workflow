import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "on-dark";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[10px]",
        variant === "on-dark"
          ? "bg-[#8c71ff] text-[#0a0a0c]"
          : "bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="size-full" fill="currentColor">
        <rect x="7" y="9" width="18" height="4" rx="2" />
        <rect x="7" y="15" width="12" height="4" rx="2" />
        <rect x="7" y="21" width="7" height="4" rx="2" />
      </svg>
    </span>
  );
}

export function BrandLockup({
  className,
  markClassName,
  textClassName,
  variant = "default",
}: {
  className?: string;
  markClassName?: string;
  textClassName?: string;
  variant?: "default" | "on-dark";
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandMark variant={variant} className={cn("size-8", markClassName)} />
      <span className={cn("text-[17px] font-bold tracking-[-0.02em]", textClassName)}>
        TeamWork
      </span>
    </div>
  );
}
