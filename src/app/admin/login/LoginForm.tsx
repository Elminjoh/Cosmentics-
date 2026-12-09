"use client";

import { startTransition, useActionState, useRef } from "react";
import { login } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const password = useRef<HTMLInputElement>(null);
  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={(e) => {
        // Dispatch manually so a wrong password doesn't wipe the email field
        // (React resets forms submitted through the `action` prop).
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (password.current) password.current.value = "";
        startTransition(() => action(fd));
      }}
    >
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input ref={password} id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
