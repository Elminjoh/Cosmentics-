"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Copy, Eraser, Plus, Repeat, X } from "lucide-react";
import { getWeekWindows, saveTemplate, saveWeek } from "@/app/admin/(panel)/availability/actions";
import type { ActionState } from "@/lib/action-state";
import type { Range } from "@/lib/slots";
import { addDays, formatDayMonth, formatTime, minutesToHHMM, WEEKDAYS, weekdayIndex } from "@/lib/time";
import { FormMessage } from "./ui";

const TIME_OPTIONS = Array.from({ length: (24 * 60 - 6 * 60) / 30 + 1 }, (_, i) => 6 * 60 + i * 30); // 06:00 → 24:00

type BookingChip = { id: string; start: number; end: number; name: string; status: string };

function nextRange(ranges: Range[]): Range {
  const last = ranges[ranges.length - 1];
  if (!last) return { start: 10 * 60, end: 17 * 60 };
  const start = Math.min(last.end + 60, 22 * 60);
  return { start, end: Math.min(start + 180, 24 * 60) };
}

function RangesRow({ ranges, onChange, disabled }: { ranges: Range[]; onChange: (r: Range[]) => void; disabled?: boolean }) {
  const update = (i: number, patch: Partial<Range>) => onChange(ranges.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {ranges.map((r, i) => {
        const invalid = r.end <= r.start;
        return (
          <div key={i} className={`flex items-center gap-1 rounded-md border bg-surface py-1 pl-1 pr-1 ${invalid ? "border-red-400" : "border-line"}`}>
            <select aria-label="From" disabled={disabled} value={r.start} onChange={(e) => update(i, { start: Number(e.target.value) })} className="rounded bg-transparent px-1.5 py-1 text-sm">
              {TIME_OPTIONS.filter((t) => t < 24 * 60).map((t) => (
                <option key={t} value={t}>
                  {minutesToHHMM(t)}
                </option>
              ))}
            </select>
            <span className="text-muted">–</span>
            <select aria-label="Until" disabled={disabled} value={r.end} onChange={(e) => update(i, { end: Number(e.target.value) })} className="rounded bg-transparent px-1.5 py-1 text-sm">
              {TIME_OPTIONS.filter((t) => t > 6 * 60).map((t) => (
                <option key={t} value={t}>
                  {t === 24 * 60 ? "midnight" : minutesToHHMM(t)}
                </option>
              ))}
            </select>
            {!disabled && (
              <button type="button" onClick={() => onChange(ranges.filter((_, j) => j !== i))} className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-line/60 hover:text-ink" aria-label="Remove these hours">
                <X size={14} />
              </button>
            )}
          </div>
        );
      })}
      {!disabled && (
        <button type="button" onClick={() => onChange([...ranges, nextRange(ranges)])} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-accent hover:bg-accent/10">
          <Plus size={15} /> {ranges.length ? "Add more" : "Open this day"}
        </button>
      )}
    </div>
  );
}

export function WeekEditor({
  week,
  today,
  initial,
  bookings,
  hasTemplate,
  template,
}: {
  week: string;
  today: string;
  initial: Record<string, Range[]>;
  bookings: Record<string, BookingChip[]>;
  hasTemplate: boolean;
  template: Range[][];
}) {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const [days, setDays] = useState<Record<string, Range[]>>(initial);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<ActionState>(undefined);
  const [saving, startSave] = useTransition();
  const [copying, startCopy] = useTransition();

  // Pick up fresh server data (e.g. after "Apply usual week") unless there
  // are unsaved edits on screen.
  const initialKey = JSON.stringify(initial);
  const [syncedKey, setSyncedKey] = useState(initialKey);
  if (initialKey !== syncedKey) {
    setSyncedKey(initialKey);
    if (!dirty) setDays(initial);
  }

  const editable = (d: string) => d >= today;
  const set = (date: string, ranges: Range[]) => {
    setDays((prev) => ({ ...prev, [date]: ranges }));
    setDirty(true);
  };
  const setAll = (fn: (date: string) => Range[]) => {
    setDays((prev) => {
      const next = { ...prev };
      for (const d of dates) if (editable(d)) next[d] = fn(d);
      return next;
    });
    setDirty(true);
  };

  const invalid = dates.some((d) => (days[d] ?? []).some((r) => r.end <= r.start));

  return (
    <div className="rounded-md border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
        <div className="flex items-center gap-1">
          <Link href={`/admin/availability?week=${addDays(week, -7)}`} className="grid h-9 w-9 place-items-center rounded-md hover:bg-line/50" aria-label="Previous week">
            <ChevronLeft size={18} />
          </Link>
          <p className="min-w-44 text-center font-medium">
            {formatDayMonth(week)} – {formatDayMonth(addDays(week, 6))}
          </p>
          <Link href={`/admin/availability?week=${addDays(week, 7)}`} className="grid h-9 w-9 place-items-center rounded-md hover:bg-line/50" aria-label="Next week">
            <ChevronRight size={18} />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={copying}
            onClick={() =>
              startCopy(async () => {
                const prev = await getWeekWindows(addDays(week, -7));
                setAll((d) => prev[addDays(d, -7)] ?? []);
              })
            }
            className="btn rounded-md border border-line px-3 py-2 text-xs hover:border-ink"
          >
            <Copy size={14} /> {copying ? "Copying…" : "Copy last week"}
          </button>
          <button
            type="button"
            disabled={!hasTemplate}
            title={hasTemplate ? undefined : "Set up your usual week below first"}
            onClick={() => setAll((d) => template[weekdayIndex(d)] ?? [])}
            className="btn rounded-md border border-line px-3 py-2 text-xs hover:border-ink"
          >
            <Repeat size={14} /> Use usual week
          </button>
          <button type="button" onClick={() => setAll(() => [])} className="btn rounded-md border border-line px-3 py-2 text-xs hover:border-ink">
            <Eraser size={14} /> Clear
          </button>
        </div>
      </div>

      <ul className="divide-y divide-line">
        {dates.map((date) => {
          const ranges = days[date] ?? [];
          const isPast = !editable(date);
          const booked = bookings[date] ?? [];
          return (
            <li key={date} className={`grid gap-3 p-4 sm:grid-cols-[150px_1fr] sm:p-5 ${isPast ? "bg-bg/60 opacity-60" : ""}`}>
              <div>
                <p className="font-medium text-ink">{WEEKDAYS[weekdayIndex(date)]}</p>
                <p className="text-sm text-muted">
                  {formatDayMonth(date)}
                  {date === today ? " · today" : ""}
                </p>
              </div>
              <div className="space-y-2">
                {ranges.length === 0 && isPast ? <p className="py-1.5 text-sm text-muted">—</p> : null}
                {ranges.length === 0 && !isPast && <p className="text-sm text-muted">Closed</p>}
                <RangesRow ranges={ranges} onChange={(r) => set(date, r)} disabled={isPast} />
                {booked.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {booked.map((b) => (
                      <Link
                        key={b.id}
                        href={`/admin/bookings/${b.id}`}
                        className={`rounded px-2 py-0.5 text-xs ${b.status === "PENDING" ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}
                      >
                        {formatTime(b.start)}–{formatTime(b.end)} · {b.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-4 border-t border-line bg-surface/95 p-4 backdrop-blur sm:p-5">
        <button
          type="button"
          disabled={saving || invalid || !dirty}
          onClick={() =>
            startSave(async () => {
              // The action revalidates the page itself — no extra refresh needed.
              const res = await saveWeek(week, days);
              setState(res);
              if (res?.ok) setDirty(false);
            })
          }
          className="btn-primary rounded-md px-5 py-2.5"
        >
          {saving ? "Saving…" : "Save this week"}
        </button>
        {dirty && !invalid && <span className="text-sm text-amber-700">Unsaved changes</span>}
        {invalid && <span className="text-sm text-red-700">An end time is before its start time.</span>}
        <FormMessage state={state} />
      </div>
    </div>
  );
}

export function TemplateEditor({ initial }: { initial: Range[][] }) {
  const [days, setDays] = useState<Range[][]>(initial);
  const [state, setState] = useState<ActionState>(undefined);
  const [saving, startSave] = useTransition();
  const invalid = days.some((ranges) => ranges.some((r) => r.end <= r.start));

  return (
    <div>
      <ul className="divide-y divide-line rounded-md border border-line">
        {WEEKDAYS.map((name, i) => (
          <li key={name} className="grid gap-2 p-3 sm:grid-cols-[150px_1fr] sm:items-center sm:p-4">
            <p className="text-sm font-medium">{name}</p>
            <RangesRow ranges={days[i]} onChange={(r) => setDays((prev) => prev.map((d, j) => (j === i ? r : d)))} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          disabled={saving || invalid}
          onClick={() => startSave(async () => setState(await saveTemplate(days)))}
          className="btn-primary rounded-md px-5 py-2.5"
        >
          {saving ? "Saving…" : "Save usual week"}
        </button>
        <FormMessage state={state} />
      </div>
    </div>
  );
}
