import { describe, expect, it } from "vitest";
import { computeSlots, mergeRanges, overlaps } from "@/lib/slots";

const h = (n: number) => n * 60;

describe("mergeRanges", () => {
  it("merges overlapping and touching ranges and sorts them", () => {
    expect(
      mergeRanges([
        { start: h(13), end: h(18) },
        { start: h(10), end: h(13) },
        { start: h(19), end: h(20) },
      ]),
    ).toEqual([
      { start: h(10), end: h(18) },
      { start: h(19), end: h(20) },
    ]);
  });

  it("drops empty or inverted ranges", () => {
    expect(mergeRanges([{ start: h(10), end: h(10) }, { start: h(12), end: h(11) }])).toEqual([]);
  });
});

describe("overlaps", () => {
  it("treats back-to-back appointments as not overlapping", () => {
    expect(overlaps({ start: h(10), end: h(12) }, { start: h(12), end: h(14) })).toBe(false);
  });
  it("respects a buffer", () => {
    expect(overlaps({ start: h(10), end: h(12) }, { start: h(12), end: h(14) }, 15)).toBe(true);
  });
});

describe("computeSlots", () => {
  const window = [{ start: h(9), end: h(17) }];

  it("offers hourly starts where the whole appointment fits", () => {
    expect(computeSlots({ windows: window, busy: [], duration: h(5), interval: 60 })).toEqual([h(9), h(10), h(11), h(12)]);
  });

  it("never offers a start that would overlap an existing booking", () => {
    const slots = computeSlots({ windows: window, busy: [{ start: h(12), end: h(14) }], duration: h(2), interval: 60 });
    expect(slots).toEqual([h(9), h(10), h(14), h(15)]);
  });

  it("blocks long services that would run into a booking", () => {
    // A 5hr service can't start at 9 because 9–14 hits the 13:00 booking.
    const slots = computeSlots({ windows: window, busy: [{ start: h(13), end: h(14) }], duration: h(5), interval: 60 });
    expect(slots).toEqual([]);
  });

  it("applies a break between clients", () => {
    const slots = computeSlots({ windows: window, busy: [{ start: h(12), end: h(13) }], duration: h(1), interval: 60, buffer: 30 });
    expect(slots).toEqual([h(9), h(10), h(14), h(15), h(16)]);
  });

  it("skips times before the earliest allowed minute (minimum notice)", () => {
    expect(computeSlots({ windows: window, busy: [], duration: h(2), interval: 60, earliest: h(13) + 1 })).toEqual([h(14), h(15)]);
  });

  it("lets an appointment span two touching windows", () => {
    const slots = computeSlots({
      windows: [
        { start: h(10), end: h(13) },
        { start: h(13), end: h(16) },
      ],
      busy: [],
      duration: h(6),
      interval: 60,
    });
    expect(slots).toEqual([h(10)]);
  });

  it("supports half-hour intervals", () => {
    expect(computeSlots({ windows: [{ start: h(10), end: h(12) }], busy: [], duration: 60, interval: 30 })).toEqual([600, 630, 660]);
  });

  it("returns nothing when there are no windows", () => {
    expect(computeSlots({ windows: [], busy: [], duration: 60, interval: 60 })).toEqual([]);
  });
});
