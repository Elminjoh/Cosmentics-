import { describe, expect, it } from "vitest";
import { formatDuration, formatPrice, parsePriceToPence, shortName, slugify, toInternationalNumber, whatsappLink } from "@/lib/format";
import { buildIcs, googleCalendarLink } from "@/lib/ics";
import { hashPassword, verifyPassword } from "@/lib/password";
import { moveInList } from "@/lib/reorder";
import { signSession, verifySession } from "@/lib/session";
import { PALETTES, contrastRatio, themeVars } from "@/lib/theme";

describe("format", () => {
  it("formats prices", () => {
    expect(formatPrice(3000)).toBe("£30");
    expect(formatPrice(4550, true)).toBe("from £45.50");
    expect(parsePriceToPence("£45.5")).toBe(4550);
    expect(parsePriceToPence("1,200")).toBe(120000);
    expect(parsePriceToPence("abc")).toBeNull();
  });

  it("formats durations", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(330)).toBe("5 hrs 30 min");
  });

  it("normalises UK numbers for WhatsApp", () => {
    expect(toInternationalNumber("07700 900123")).toBe("447700900123");
    expect(toInternationalNumber("+44 7700 900123")).toBe("447700900123");
    expect(whatsappLink("07700900123", "Hi")).toBe("https://wa.me/447700900123?text=Hi");
  });

  it("shortens names for public reviews", () => {
    expect(shortName("Jade Amara Morgan")).toBe("Jade M.");
    expect(shortName("Jade")).toBe("Jade");
  });

  it("slugifies", () => {
    expect(slugify("Kids (under 10)")).toBe("kids-under-10");
    expect(slugify("Men's Braids & Locs")).toBe("men-s-braids-and-locs");
  });

  it("reorders", () => {
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(moveInList(items, "b", "up").map((i) => i.id)).toEqual(["b", "a", "c"]);
    expect(moveInList(items, "c", "down").map((i) => i.id)).toEqual(["a", "b", "c"]);
  });
});

describe("calendar", () => {
  it("builds a valid iCal file with escaped text and CRLF line endings", () => {
    const ics = buildIcs({
      name: "Test",
      events: [{ uid: "1@x", start: new Date("2026-11-26T10:00:00Z"), end: new Date("2026-11-26T15:00:00Z"), summary: "Braids, knotless; long", description: "Line 1\nLine 2" }],
    });
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20261126T100000Z");
    expect(ics).toContain("SUMMARY:Braids\\, knotless\\; long");
    expect(ics).toContain("DESCRIPTION:Line 1\\nLine 2");
    expect(ics.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });

  it("builds a Google Calendar link in local time", () => {
    const url = new URL(googleCalendarLink({ title: "Braids", date: "2026-11-26", startMinute: 600, endMinute: 900 }));
    expect(url.searchParams.get("dates")).toBe("20261126T100000/20261126T150000");
    expect(url.searchParams.get("ctz")).toBe("Europe/London");
  });
});

describe("auth", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("signs sessions and rejects tampering", async () => {
    const token = await signSession("admin-1", 3);
    expect(await verifySession(token)).toMatchObject({ sub: "admin-1", v: 3 });
    const [body, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "someone-else", v: 3, exp: Date.now() + 1e9 })).toString("base64url");
    expect(await verifySession(`${forged}.${sig}`)).toBeNull();
    expect(await verifySession(`${body}.x${sig.slice(1)}`)).toBeNull();
    expect(await verifySession("garbage")).toBeNull();
  });
});

describe("theme", () => {
  it("keeps every palette readable (WCAG AA for body and accent text)", () => {
    for (const [key, p] of Object.entries(PALETTES)) {
      expect(contrastRatio(p.ink, p.bg), `${key} ink`).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(p.muted, p.bg), `${key} muted`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.accent, p.bg), `${key} accent`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.deepInk, p.deep), `${key} deep`).toBeGreaterThanOrEqual(7);
    }
  });

  it("picks readable button text for a custom accent", () => {
    expect(themeVars("ivory", "#F5D76E", "editorial")["--c-accent-ink"]).toBe("#141414");
    expect(themeVars("ivory", "#5B2A86", "editorial")["--c-accent-ink"]).toBe("#FFFFFF");
    expect(themeVars("ivory", "not-a-color", "editorial")["--c-accent"]).toBe(PALETTES.ivory.accent);
  });
});
