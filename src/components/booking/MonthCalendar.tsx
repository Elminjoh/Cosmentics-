"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateMedium, formatMonth, monthDates, WEEKDAYS_SHORT, weekdayIndex } from "@/lib/time";

export function MonthCalendar({
  month,
  available,
  selected,
  today,
  loading,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onSelect,
}: {
  month: string;
  available: Record<string, number[]> | undefined;
  selected: string | null;
  today: string;
  loading: boolean;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (date: string) => void;
}) {
  const dates = monthDates(month);
  const lead = weekdayIndex(dates[0]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <button type="button" onClick={onPrev} disabled={!canPrev} className="grid h-10 w-10 place-items-center text-ink disabled:opacity-25" aria-label="Previous month">
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <p className="font-display text-xl" aria-live="polite">
          {formatMonth(month)}
        </p>
        <button type="button" onClick={onNext} disabled={!canNext} className="grid h-10 w-10 place-items-center text-ink disabled:opacity-25" aria-label="Next month">
          <ChevronRight size={20} strokeWidth={1.5} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[0.68rem] font-medium uppercase tracking-[0.12em] text-muted">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="pb-3">
            {d}
          </div>
        ))}
      </div>

      <div className={`grid grid-cols-7 gap-y-1.5 transition-opacity ${loading ? "opacity-40" : ""}`} aria-busy={loading}>
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} />
        ))}
        {dates.map((date) => {
          const slots = available?.[date]?.length ?? 0;
          const isSelected = selected === date;
          const isToday = date === today;
          const day = Number(date.slice(8));
          return (
            <div key={date} className="flex justify-center">
              <button
                type="button"
                disabled={!slots}
                onClick={() => onSelect(date)}
                aria-pressed={isSelected}
                aria-label={`${formatDateMedium(date)}${slots ? `, ${slots} time${slots === 1 ? "" : "s"} available` : ", unavailable"}`}
                className={`relative grid h-11 w-11 place-items-center rounded-full text-[0.95rem] transition-colors sm:h-12 sm:w-12 ${
                  isSelected
                    ? "bg-accent font-semibold text-accent-ink"
                    : slots
                      ? "bg-accent/10 font-semibold text-ink hover:bg-accent/20"
                      : "cursor-default text-muted/45"
                }`}
              >
                {day}
                {isToday && <span className={`absolute bottom-1.5 h-1 w-1 rounded-full ${isSelected ? "bg-accent-ink" : "bg-ink/60"}`} aria-hidden="true" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
