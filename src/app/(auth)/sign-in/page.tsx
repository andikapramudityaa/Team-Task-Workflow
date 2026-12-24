import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { auth } from "@/auth";
import { BrandPanel } from "@/components/auth/brand-panel";
import { SignInForm } from "@/components/auth/sign-in-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/projects");

  return (
    <main className="min-h-svh bg-background lg:grid lg:grid-cols-[560px_1fr]">
      <BrandPanel />

      <section className="relative flex min-h-[calc(100svh-236px)] justify-center px-5 pt-8 pb-12 lg:min-h-svh lg:items-center lg:px-10 lg:py-12">
        <div className="absolute top-4 right-4 lg:top-8 lg:right-8">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-[460px]">
          <h1 className="font-serif text-[24px] leading-[1.2] font-bold tracking-[-0.02em] text-foreground lg:text-[38px] lg:leading-[1.15]">
            Welcome back
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground lg:mt-3 lg:text-sm">
            Sign in to keep the team&apos;s work moving.
          </p>

          <div className="mt-7 lg:mt-8">
            <SignInForm />
          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground lg:text-[13px]">
            New teammate? Open your invite link to join.
          </p>

          <div className="mt-7 flex items-start gap-4 rounded-[22px] bg-muted p-4 lg:mt-8 lg:p-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-accent text-accent-foreground lg:size-10">
              <Lock className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-foreground">Invite-only workspace</p>
              <p className="mt-1 text-xs leading-[1.5] text-muted-foreground">
                New teammates join with a copy-link invite from the owner.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
