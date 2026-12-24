"use client";

import { useActionState } from "react";
import { setupOwner } from "@/lib/setup-actions";
import type { AuthFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthFormState = undefined;

const inputClass =
  "h-12 rounded-md border-border bg-card px-4 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50";
const labelClass = "text-xs font-semibold text-foreground";

export function SetupForm() {
  const [state, formAction, pending] = useActionState(setupOwner, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="name" className={labelClass}>
          Your name
        </Label>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          placeholder="Andika Pramuditya"
          required
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className={labelClass}>
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@graven.dev"
          required
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className={labelClass}>
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
          minLength={8}
          className={inputClass}
        />
        <p className="text-[11px] text-muted-foreground">At least 8 characters.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="workspaceName" className={labelClass}>
          Workspace name
        </Label>
        <Input
          id="workspaceName"
          name="workspaceName"
          autoComplete="organization"
          placeholder="Graven"
          required
          className={inputClass}
        />
      </div>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-md text-sm font-semibold shadow-xs transition-colors hover:bg-primary-hover"
      >
        {pending ? "Creating workspace…" : "Create workspace"}
      </Button>
    </form>
  );
}
