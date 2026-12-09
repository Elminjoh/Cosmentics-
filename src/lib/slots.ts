// Pure slot maths — no database, fully unit tested.

export type Range = { start: number; end: number };

/** Sort and merge overlapping or touching ranges. */
export function mergeRanges(ranges: Range[]): Range[] {
  const sorted = ranges.filter((r) => r.end > r.start).sort((a, b) => a.start - b.start);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function overlaps(a: Range, b: Range, buffer = 0) {
  return a.start < b.end + buffer && b.start < a.end + buffer;
}

/**
 * Start times (minutes from midnight) at which an appointment of `duration`
 * fits entirely inside an availability window, doesn't clash with anything
 * already booked (plus an optional buffer either side), and isn't before
 * `earliest`. Slots step by `interval` from the start of each window.
 */
export function computeSlots(opts: {
  windows: Range[];
  busy: Range[];
  duration: number;
  interval: number;
  buffer?: number;
  earliest?: number;
}): number[] {
  const { duration, buffer = 0, earliest = 0 } = opts;
  const interval = Math.max(5, opts.interval);
  if (duration <= 0) return [];
  const slots: number[] = [];
  for (const w of mergeRanges(opts.windows)) {
    for (let t = w.start; t + duration <= w.end; t += interval) {
      if (t < earliest) continue;
      const candidate = { start: t, end: t + duration };
      if (opts.busy.some((b) => overlaps(candidate, b, buffer))) continue;
      slots.push(t);
    }
  }
  return slots;
}
