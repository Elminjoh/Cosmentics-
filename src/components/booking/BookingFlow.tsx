"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { requestBooking } from "@/app/(site)/actions";
import { formatDuration, formatPrice } from "@/lib/format";
import { addMonths, formatDateLong, formatDateMedium, formatTime, formatTimeRange } from "@/lib/time";
import { MonthCalendar } from "./MonthCalendar";

type Service = { id: string; name: string; description: string; pricePence: number; priceIsFrom: boolean; durationMinutes: number };
type Category = { id: string; name: string; headline: string; services: Service[] };
type Options = { requirePolicyAgree: boolean; successMessage: string; locationArea: string; firstMonth: string; lastMonth: string; today: string };

const STEPS = ["Service", "Date & time", "Your details", "Confirm"];

export function BookingFlow({ categories, initialServiceId, options }: { categories: Category[]; initialServiceId?: string; options: Options }) {
  const allServices = useMemo(() => categories.flatMap((c) => c.services.map((s) => ({ ...s, categoryId: c.id }))), [categories]);
  const initial = allServices.find((s) => s.id === initialServiceId);

  const [step, setStep] = useState(initial ? 1 : 0);
  const [categoryId, setCategoryId] = useState<string | null>(initial?.categoryId ?? (categories.length === 1 ? categories[0].id : null));
  const [serviceId, setServiceId] = useState<string | null>(initial?.id ?? null);
  const [month, setMonth] = useState(options.firstMonth);
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [details, setDetails] = useState({ name: "", phone: "", email: "", notes: "", agreed: false, website: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; manageToken: string } | null>(null);
  const [submitting, startSubmit] = useTransition();

  const [monthCache, setMonthCache] = useState<Record<string, Record<string, number[]>>>({});
  const [fetchError, setFetchError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const service = allServices.find((s) => s.id === serviceId) ?? null;
  const category = categories.find((c) => c.id === categoryId) ?? null;
  const cacheKey = serviceId ? `${serviceId}:${month}` : null;
  const monthData = cacheKey ? monthCache[cacheKey] : undefined;
  const loadingMonth = step === 1 && Boolean(cacheKey) && !monthData && !fetchError;

  useEffect(() => {
    if (step !== 1 || !serviceId || !cacheKey || monthCache[cacheKey]) return;
    let cancelled = false;
    fetch(`/api/availability?serviceId=${encodeURIComponent(serviceId)}&month=${month}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { days: Record<string, number[]> }) => {
        if (!cancelled) setMonthCache((c) => ({ ...c, [cacheKey]: data.days }));
      })
      .catch(() => {
        if (!cancelled) setFetchError("Couldn't load available times. Please check your connection and try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [step, serviceId, month, cacheKey, monthCache]);

  function goTo(next: number) {
    setError(null);
    setStep(next);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function chooseService(id: string) {
    if (id !== serviceId) {
      setDate(null);
      setStart(null);
    }
    setServiceId(id);
    goTo(1);
  }

  function changeMonth(delta: number) {
    setFetchError(null);
    setMonth((m) => addMonths(m, delta));
  }

  function retryFetch() {
    setFetchError(null);
    setMonthCache((c) => ({ ...c }));
  }

  function submit() {
    if (!service || !date || start === null) return;
    setError(null);
    startSubmit(async () => {
      const res = await requestBooking({
        serviceId: service.id,
        date,
        startMinute: start,
        name: details.name,
        email: details.email,
        phone: details.phone,
        notes: details.notes,
        agreed: details.agreed,
        website: details.website,
      });
      if (res.ok) {
        setDone({ reference: res.reference, manageToken: res.manageToken });
        goTo(4);
      } else if (res.slotTaken) {
        setStart(null);
        setMonthCache((c) => {
          const next = { ...c };
          if (cacheKey) delete next[cacheKey];
          return next;
        });
        setStep(1);
        setError(res.error);
      } else {
        setError(res.error);
      }
    });
  }

  const slotsForDate = date && monthData ? (monthData[date] ?? []) : [];
  const monthHasSlots = monthData ? Object.keys(monthData).length > 0 : true;

  // ---------------------------------------------------------------- Done
  if (step === 4 && done && service && date && start !== null) {
    return (
      <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-28 border border-line bg-surface p-8 text-center sm:p-12">
        <CheckCircle2 className="mx-auto text-accent" size={44} strokeWidth={1.25} />
        <h2 className="display mt-6 text-4xl">Request sent</h2>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted">{options.successMessage}</p>
        <dl className="mx-auto mt-10 max-w-sm space-y-3 border-t border-line pt-8 text-left text-sm">
          <Row label="Service" value={service.name} />
          <Row label="When" value={`${formatDateMedium(date)}, ${formatTime(start)}`} />
          <Row label="Reference" value={done.reference} />
        </dl>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {done.manageToken && (
            <Link href={`/booking/${done.manageToken}`} className="btn-outline">
              View my booking
            </Link>
          )}
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-28">
      {/* Progress */}
      <div className="mb-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="eyebrow">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
          <ol className="hidden gap-6 text-sm sm:flex">
            {STEPS.map((label, i) => (
              <li key={label} className={i === step ? "text-accent" : i < step ? "text-ink" : "text-muted/60"}>
                {label}
              </li>
            ))}
          </ol>
        </div>
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {STEPS.map((label, i) => (
            <div key={label} className={`h-[3px] ${i <= step ? "bg-accent/80" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-7">
          {error && (
            <p role="alert" className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          {/* ----------------------------------------------------- Step 1 */}
          {step === 0 && (
            <section aria-labelledby="step-service">
              <StepTitle id="step-service" onBack={category && categories.length > 1 ? () => setCategoryId(null) : undefined}>
                {category ? category.name : "Choose a service"}
              </StepTitle>
              {!category ? (
                <>
                  <p className="mb-8 text-muted">Start with a category, then pick the treatment.</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {categories.map((c) => {
                      const min = Math.min(...c.services.map((s) => s.pricePence));
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCategoryId(c.id)}
                          className="group flex min-h-40 flex-col justify-between border border-line bg-surface p-6 text-left transition-colors hover:border-accent"
                        >
                          <span className="font-display text-[1.75rem] leading-tight text-ink">{c.name}</span>
                          <span className="mt-6 flex items-end justify-between gap-3 text-sm text-muted">
                            <span>
                              {c.services.length} service{c.services.length === 1 ? "" : "s"} · from {formatPrice(min)}
                            </span>
                            <ChevronRight size={18} className="shrink-0 transition-transform group-hover:translate-x-1" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <ul className="border-t border-line">
                  {category.services.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => chooseService(s.id)}
                        className={`group flex w-full items-start justify-between gap-6 border-b border-line py-5 text-left transition-colors hover:bg-surface sm:px-3 ${
                          s.id === serviceId ? "bg-surface" : ""
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block font-display text-xl text-ink">{s.name}</span>
                          {s.description && <span className="mt-1 block text-sm text-muted">{s.description}</span>}
                          <span className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                            <Clock size={14} strokeWidth={1.5} /> {formatDuration(s.durationMinutes)}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-3 pt-1">
                          <span className="text-sm font-medium text-ink">{formatPrice(s.pricePence, s.priceIsFrom)}</span>
                          <ArrowRight size={16} className="text-accent transition-transform group-hover:translate-x-1" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* ----------------------------------------------------- Step 2 */}
          {step === 1 && service && (
            <section aria-labelledby="step-time">
              <StepTitle id="step-time" onBack={() => goTo(0)}>
                Pick a date &amp; time
              </StepTitle>
              <div className="grid gap-10 border border-line bg-surface p-5 sm:p-8 md:grid-cols-[1fr_200px]">
                <div>
                  <MonthCalendar
                    month={month}
                    available={monthData}
                    selected={date}
                    today={options.today}
                    loading={loadingMonth}
                    canPrev={month > options.firstMonth}
                    canNext={month < options.lastMonth}
                    onPrev={() => changeMonth(-1)}
                    onNext={() => changeMonth(1)}
                    onSelect={(d) => {
                      setDate(d);
                      setStart(null);
                    }}
                  />
                  {fetchError && (
                    <p className="mt-6 text-sm text-red-700">
                      {fetchError}{" "}
                      <button type="button" onClick={retryFetch} className="underline">
                        Try again
                      </button>
                    </p>
                  )}
                  {!loadingMonth && !fetchError && !monthHasSlots && (
                    <div className="mt-6 border-t border-line pt-5 text-sm text-muted">
                      No free times left this month for this service.
                      {month < options.lastMonth && (
                        <button type="button" onClick={() => changeMonth(1)} className="ml-1 text-ink underline underline-offset-4">
                          Check next month
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="md:border-l md:border-line md:pl-8">
                  {date ? (
                    <>
                      <p className="mb-4 text-sm font-medium text-ink">{formatDateMedium(date)}</p>
                      <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1 md:grid-cols-1">
                        {slotsForDate.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setStart(t)}
                            aria-pressed={start === t}
                            className={`border px-3 py-3 text-sm font-medium transition-colors ${
                              start === t ? "border-accent bg-accent text-accent-ink" : "border-accent/40 text-ink hover:border-accent"
                            }`}
                          >
                            {formatTime(t)}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm leading-relaxed text-muted">Choose a highlighted day to see available times.</p>
                  )}
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button type="button" className="btn-primary" disabled={!date || start === null} onClick={() => goTo(2)}>
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            </section>
          )}

          {/* ----------------------------------------------------- Step 3 */}
          {step === 2 && (
            <section aria-labelledby="step-details">
              <StepTitle id="step-details" onBack={() => goTo(1)}>
                Your details
              </StepTitle>
              <form
                className="space-y-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  goTo(3);
                }}
              >
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label>
                    Website
                    <input tabIndex={-1} autoComplete="off" value={details.website} onChange={(e) => setDetails({ ...details, website: e.target.value })} />
                  </label>
                </div>
                <Field label="Full name" id="bk-name">
                  <input id="bk-name" required minLength={2} maxLength={80} autoComplete="name" className="field" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
                </Field>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field label="Mobile number" id="bk-phone" hint="So I can reach you about your appointment.">
                    <input id="bk-phone" type="tel" required autoComplete="tel" inputMode="tel" minLength={7} maxLength={30} className="field" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
                  </Field>
                  <Field label="Email" id="bk-email" hint="Your confirmation is sent here.">
                    <input id="bk-email" type="email" required autoComplete="email" className="field" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
                  </Field>
                </div>
                <Field label="Anything I should know? (optional)" id="bk-notes">
                  <textarea
                    id="bk-notes"
                    rows={4}
                    maxLength={1000}
                    className="field resize-y"
                    placeholder="Length, colour, size, inspiration pics on your Instagram, whether you're bringing hair…"
                    value={details.notes}
                    onChange={(e) => setDetails({ ...details, notes: e.target.value })}
                  />
                </Field>
                {options.requirePolicyAgree && (
                  <label className="flex items-start gap-3 text-sm leading-relaxed text-muted">
                    <input type="checkbox" required checked={details.agreed} onChange={(e) => setDetails({ ...details, agreed: e.target.checked })} className="mt-1 h-4 w-4 accent-[var(--c-accent)]" />
                    <span>
                      I&apos;ve read the{" "}
                      <a href="/policies" target="_blank" className="text-ink underline underline-offset-4">
                        booking policies
                      </a>{" "}
                      (opens in a new tab).
                    </span>
                  </label>
                )}
                <div className="flex justify-end pt-2">
                  <button type="submit" className="btn-primary">
                    Review booking <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* ----------------------------------------------------- Step 4 */}
          {step === 3 && service && date && start !== null && (
            <section aria-labelledby="step-confirm">
              <StepTitle id="step-confirm" onBack={() => goTo(2)}>
                Check &amp; send
              </StepTitle>
              <dl className="space-y-4 border border-line bg-surface p-6 text-sm sm:p-8">
                <Row label="Service" value={`${service.name} · ${formatPrice(service.pricePence, service.priceIsFrom)}`} />
                <Row label="When" value={`${formatDateLong(date)}`} />
                <Row label="Time" value={`${formatTimeRange(start, start + service.durationMinutes)} (${formatDuration(service.durationMinutes)})`} />
                <Row label="Name" value={details.name} />
                <Row label="Mobile" value={details.phone} />
                <Row label="Email" value={details.email} />
                {details.notes && <Row label="Notes" value={details.notes} />}
              </dl>
              <p className="mt-6 text-sm leading-relaxed text-muted">
                This sends a booking request. Your time is held for you, and you&apos;ll get an email once it&apos;s confirmed.
              </p>
              <div className="mt-8 flex justify-end">
                <button type="button" onClick={submit} disabled={submitting} className="btn-primary min-w-56">
                  {submitting ? "Sending…" : "Send booking request"}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
          <div className="border border-line bg-surface p-6 sm:p-8 lg:sticky lg:top-28">
            <p className="eyebrow">Your appointment</p>
            <SummaryBlock label="Service" active={step === 0} onChange={step > 0 ? () => goTo(0) : undefined}>
              {service ? (
                <>
                  <span className="block font-display text-xl text-ink">{service.name}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {formatPrice(service.pricePence, service.priceIsFrom)} · {formatDuration(service.durationMinutes)}
                  </span>
                </>
              ) : (
                <em className="text-muted">Choosing…</em>
              )}
            </SummaryBlock>
            <SummaryBlock label="Date & time" active={step === 1} onChange={step > 1 ? () => goTo(1) : undefined}>
              {date && start !== null && service ? (
                <>
                  <span className="block text-ink">{formatDateMedium(date)}</span>
                  <span className="mt-1 block text-sm text-muted">{formatTimeRange(start, start + service.durationMinutes)}</span>
                </>
              ) : step === 1 ? (
                <em className="text-muted">Choosing…</em>
              ) : (
                "—"
              )}
            </SummaryBlock>
            {options.locationArea && (
              <SummaryBlock label="Where" active={false}>
                <span className="text-ink">{options.locationArea}</span>
              </SummaryBlock>
            )}
            <p className="mt-6 border-t border-line pt-5 text-xs leading-relaxed text-muted">
              Prices are a guide; complex work is quoted on the day. Appointments are confirmed personally.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StepTitle({ id, children, onBack }: { id: string; children: React.ReactNode; onBack?: () => void }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      {onBack && (
        <button type="button" onClick={onBack} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink hover:border-ink" aria-label="Back">
          <ArrowLeft size={18} strokeWidth={1.5} />
        </button>
      )}
      <h2 id={id} className="display text-3xl leading-tight sm:text-4xl">
        {children}
      </h2>
    </div>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="whitespace-pre-line break-words text-ink">{value}</dd>
    </div>
  );
}

function SummaryBlock({ label, active, onChange, children }: { label: string; active: boolean; onChange?: () => void; children: React.ReactNode }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className={`mb-2 text-[0.68rem] font-medium uppercase tracking-[0.16em] ${active ? "text-accent" : "text-muted"}`}>{label}</p>
      <div className="text-[0.95rem]">{children}</div>
      {onChange && (
        <button type="button" onClick={onChange} className="mt-2 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-accent hover:underline">
          Change
        </button>
      )}
    </div>
  );
}
