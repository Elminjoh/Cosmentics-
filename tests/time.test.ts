import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysInMonth,
  formatDateLong,
  formatTime,
  hhmmToMinutes,
  isDateKey,
  startOfWeek,
  toZoned,
  weekdayIndex,
  zonedToUtc,
} from "@/lib/time";

describe("calendar dates", () => {
  it("validates real dates only", () => {
    expect(isDateKey("2026-11-26")).toBe(true);
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("26/11/2026")).toBe(false);
  });

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("uses Monday as the first day of the week", () => {
    expect(weekdayIndex("2026-11-23")).toBe(0); // Monday
    expect(weekdayIndex("2026-11-29")).toBe(6); // Sunday
    expect(startOfWeek("2026-11-29")).toBe("2026-11-23");
  });

  it("handles months", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(daysInMonth("2028-02")).toBe(29);
  });

  it("formats for UK readers", () => {
    expect(formatDateLong("2026-11-26")).toBe("Thursday 26 November 2026");
    expect(formatTime(600)).toBe("10:00 am");
    expect(formatTime(13 * 60 + 30)).toBe("1:30 pm");
    expect(formatTime(0)).toBe("12:00 am");
    expect(hhmmToMinutes("09:15")).toBe(555);
    expect(hhmmToMinutes("25:00")).toBeNull();
  });
});

describe("Europe/London conversions", () => {
  const tz = "Europe/London";

  it("uses GMT in winter", () => {
    expect(zonedToUtc("2026-12-01", 10 * 60, tz).toISOString()).toBe("2026-12-01T10:00:00.000Z");
  });

  it("uses BST in summer", () => {
    expect(zonedToUtc("2026-07-01", 10 * 60, tz).toISOString()).toBe("2026-07-01T09:00:00.000Z");
  });

  it("handles the day the clocks go forward", () => {
    // 29 March 2026: clocks jump 01:00 → 02:00 GMT. 10:00 is BST.
    expect(zonedToUtc("2026-03-29", 10 * 60, tz).toISOString()).toBe("2026-03-29T09:00:00.000Z");
  });

  it("round-trips through toZoned", () => {
    const instant = zonedToUtc("2026-10-25", 15 * 60, tz);
    expect(toZoned(instant, tz)).toEqual({ date: "2026-10-25", minutes: 15 * 60 });
  });
});
