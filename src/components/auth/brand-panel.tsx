import { Check } from "lucide-react";
import { BrandLockup } from "@/components/brand-mark";

type BrandPanelProps = {
  eyebrow?: string;
  title?: string;
  copy?: string;
  bullets?: string[];
};

const defaultBullets = [
  "Five clear workflow stages",
  "Priority, owner, and due date at a glance",
  "Invite-only workspace for your team",
];

export function BrandPanel({
  eyebrow = "Team tasks · calm workflow",
  title = "Welcome back.",
  copy = "Pick up where you left off and keep the board moving.",
  bullets = defaultBullets,
}: BrandPanelProps) {
  return (
    <aside className="relative isolate overflow-hidden rounded-b-[28px] bg-[#0d0d12] px-5 pt-5 pb-7 text-[#f8f8fc] lg:flex lg:min-h-svh lg:flex-col lg:rounded-none lg:px-14 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-[120px] -left-[90px] size-[290px] rounded-full bg-[#8c71ff]/30 lg:-top-[130px] lg:-left-[150px] lg:size-[520px]" />
        <div className="absolute top-[96px] -right-[110px] size-[190px] rounded-full bg-[#3b82f6]/25 lg:top-auto lg:right-[-120px] lg:bottom-[60px] lg:size-[380px]" />
        <div className="absolute -top-[42px] -right-[64px] size-[130px] rounded-full bg-[#2dd4bf]/25 lg:-top-[80px] lg:right-[-70px] lg:size-[200px]" />
      </div>

      <BrandLockup variant="on-dark" className="relative" markClassName="size-7 lg:size-9" />

      <div className="relative mt-10 lg:my-auto lg:pt-6">
        <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-[#c7b8ff] uppercase lg:text-[11px]">
          {eyebrow}
        </p>
        <h2 className="mt-2.5 max-w-[350px] font-serif text-[30px] leading-[1.12] font-bold tracking-[-0.02em] lg:mt-4 lg:max-w-[460px] lg:text-[48px] lg:leading-[1.08] lg:tracking-[-0.03em]">
          {title}
        </h2>
        <p className="mt-3 max-w-[340px] text-[13px] leading-[1.5] text-[#a1a1b5] lg:mt-6 lg:max-w-[430px] lg:text-[15px] lg:leading-[1.6]">
          {copy}
        </p>
      </div>

      <div className="relative">
        {bullets.length > 0 ? (
          <ul className="mb-10 hidden space-y-4 lg:block">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-center gap-4 text-[13px] font-medium text-[#f8f8fc]/90">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#1e1b3a] text-[#c7b8ff]">
                  <Check className="size-3.5" strokeWidth={2.5} />
                </span>
                {bullet}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="hidden text-[11px] text-[#a1a1b5] lg:block">
          Enterprise Mod 2 · Built on shadcn/ui
        </p>
      </div>
    </aside>
  );
}
