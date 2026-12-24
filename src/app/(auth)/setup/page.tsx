import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AuthLayout } from "@/components/auth/auth-layout";
import { SetupForm } from "@/components/auth/setup-form";
import { hasWorkspace } from "@/lib/auth-context";

export const metadata: Metadata = {
  title: "Set up workspace",
};

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (hasWorkspace()) {
    const session = await auth();
    redirect(session?.user ? "/projects" : "/sign-in");
  }

  return (
    <AuthLayout
      brand={{
        eyebrow: "Start your workspace",
        title: "Start with a clear view.",
        copy: "Name the workspace, then invite the team when you're ready.",
        bullets: [],
      }}
    >
      <h1 className="font-serif text-[24px] leading-[1.2] font-bold tracking-[-0.025em] text-foreground lg:text-[38px] lg:leading-[1.15]">
        Set up your workspace
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground lg:mt-3 lg:text-sm">
        Start with your account, then name the team space.
      </p>

      <div className="mt-7 lg:mt-8">
        <SetupForm />
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-accent-foreground hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
