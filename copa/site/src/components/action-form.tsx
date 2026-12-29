"use client";
import { useActionState, type ReactNode } from "react";

export type FormState = { error?: string; ok?: string } | null;

export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        {children}
      </fieldset>
      {state?.error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-3 text-sm text-muted">
          {state.ok}
        </p>
      )}
    </form>
  );
}
