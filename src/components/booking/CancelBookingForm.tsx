"use client";

import { useActionState } from "react";
import { cancelBookingByToken } from "@/app/(site)/actions";

export function CancelBookingForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(cancelBookingByToken.bind(null, token), undefined);

  if (state?.ok) return <p className="mt-4 text-sm text-ink">{state.message}</p>;

  return (
    <form
      action={action}
      className="mt-5"
      onSubmit={(e) => {
        if (!confirm("Cancel this booking? This can't be undone.")) e.preventDefault();
      }}
    >
      {state && !state.ok && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn border border-red-300 text-red-800 hover:bg-red-50">
        {pending ? "Cancelling…" : "Cancel my booking"}
      </button>
    </form>
  );
}
