import type { ComponentProps, ReactNode } from "react";
import { BrandPanel } from "@/components/auth/brand-panel";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthLayoutProps = {
  brand: ComponentProps<typeof BrandPanel>;
  children: ReactNode;
};

export function AuthLayout({ brand, children }: AuthLayoutProps) {
  return (
    <main className="min-h-svh bg-background lg:grid lg:grid-cols-[560px_1fr]">
      <BrandPanel {...brand} />

      <section className="relative flex min-h-[calc(100svh-236px)] justify-center px-5 pt-8 pb-12 lg:min-h-svh lg:items-center lg:px-10 lg:py-12">
        <div className="absolute top-4 right-4 lg:top-8 lg:right-8">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-[460px]">{children}</div>
      </section>
    </main>
  );
}
