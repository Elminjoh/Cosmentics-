"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check } from "lucide-react";
import type { ActionState } from "@/lib/action-state";

export function SubmitButton({
  children,
  className = "btn-primary",
  pendingLabel = "Saving…",
  confirmMessage,
  ...rest
}: { children: React.ReactNode; className?: string; pendingLabel?: string; confirmMessage?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirmMessage && !confirm(confirmMessage)) e.preventDefault();
      }}
      {...rest}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Shows "Saved" for a moment after a successful action, or the error. */
export function FormMessage({ state }: { state: ActionState }) {
  const [dismissed, setDismissed] = useState<ActionState>(undefined);
  useEffect(() => {
    if (!state?.ok) return;
    const t = setTimeout(() => setDismissed(state), 3500);
    return () => clearTimeout(t);
  }, [state]);
  if (!state || dismissed === state) return null;
  if (state.ok)
    return (
      <span role="status" className="inline-flex items-center gap-1.5 text-sm text-emerald-700">
        <Check size={16} /> {state.message || "Saved"}
      </span>
    );
  return (
    <span role="alert" className="text-sm text-red-700">
      {state.error}
    </span>
  );
}

/** A form bound to a server action, with a save button and inline status. */
export function ActionForm({
  action,
  children,
  submitLabel = "Save changes",
  className = "space-y-5",
  footerClassName = "",
  resetOnSuccess = false,
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
  footerClassName?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  // Dispatch manually rather than via <form action>, so React doesn't reset
  // the fields after submit — a validation error must not wipe her typing.
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <div className={`flex flex-wrap items-center gap-4 pt-1 ${footerClassName}`}>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: React.ReactNode; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

export function Toggle({ name, defaultChecked, label, hint }: { name: string; defaultChecked?: boolean; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40" />
      <span>
        <span className="block text-sm text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}
