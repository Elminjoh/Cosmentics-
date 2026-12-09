"use client";

import { startTransition, useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitReview } from "@/app/(site)/actions";

export function ReviewForm({ services, prefill }: { services: string[]; prefill: { name: string; serviceName: string; token: string } | null }) {
  const [state, action, pending] = useActionState(submitReview, undefined);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [ratingError, setRatingError] = useState(false);

  if (state?.ok) {
    return (
      <div className="flex items-start gap-4 border border-line bg-surface p-8">
        <CheckCircle2 className="mt-0.5 shrink-0 text-accent" size={24} strokeWidth={1.5} />
        <div>
          <p className="font-display text-2xl">Thank you!</p>
          <p className="mt-2 text-muted">{state.message || "Your review has been received."}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        // Manual dispatch so a server-side error doesn't clear what they typed.
        e.preventDefault();
        if (!rating) {
          setRatingError(true);
          return;
        }
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {prefill && <input type="hidden" name="b" value={prefill.token} />}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset>
        <legend className="label">Your rating</legend>
        <input type="hidden" name="rating" value={rating || ""} />
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setRating(n);
                setRatingError(false);
              }}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n === 1 ? "" : "s"}`}
              aria-pressed={rating === n}
              className="p-1 text-accent"
            >
              <svg width="30" height="30" viewBox="0 0 20 20" aria-hidden="true" className={(hover || rating) >= n ? "" : "opacity-25"}>
                <path fill="currentColor" d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
              </svg>
            </button>
          ))}
        </div>
        {ratingError && <p className="mt-1 text-sm text-red-700">Please tap a star rating.</p>}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="rv-name" className="label">
            Your name
          </label>
          <input id="rv-name" name="name" required minLength={2} maxLength={60} defaultValue={prefill?.name} className="field" autoComplete="name" />
          <p className="mt-1.5 text-xs text-muted">Shown as first name and initial.</p>
        </div>
        <div>
          <label htmlFor="rv-service" className="label">
            Service (optional)
          </label>
          <select id="rv-service" name="serviceName" defaultValue={prefill?.serviceName ?? ""} className="field">
            <option value="">—</option>
            {prefill && !services.includes(prefill.serviceName) && <option value={prefill.serviceName}>{prefill.serviceName}</option>}
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="rv-body" className="label">
          Your review
        </label>
        <textarea id="rv-body" name="body" required minLength={10} maxLength={1500} rows={5} className="field resize-y" placeholder="How did it go? How long did it last?" />
      </div>

      {state && !state.ok && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Sending…" : "Send review"}
      </button>
    </form>
  );
}
