"use client";

import { useActionState, useState } from "react";
import { authenticate, type SignInState } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { DismissibleAlert } from "@/components/ui/dismissible-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: SignInState = undefined;

export function SignInForm() {
  const [state, formAction, pending] = useActionState(authenticate, initialState);
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email" className="text-xs font-semibold text-foreground">
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@graven.dev"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={state?.error ? true : undefined}
          className="h-12 rounded-md border-border bg-card px-4 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-xs font-semibold text-foreground">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••••••"
          required
          aria-invalid={state?.error ? true : undefined}
          className="h-12 rounded-md border-border bg-card px-4 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </div>

      <DismissibleAlert alert={state} />

      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-md text-sm font-semibold shadow-xs transition-colors hover:bg-primary-hover"
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
