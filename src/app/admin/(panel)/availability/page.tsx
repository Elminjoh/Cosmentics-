import type { Metadata } from "next";
import Link from "next/link";
import { TemplateEditor, WeekEditor } from "@/components/admin/AvailabilityEditor";
import { Card, PageTitle } from "@/components/admin/server-ui";
import { ActionForm, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDuration } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import type { Range } from "@/lib/slots";
import { addDays, formatDayMonth, isDateKey, startOfWeek, todayKey } from "@/lib/time";
import { applyTemplate } from "./actions";

export const metadata: Metadata = { title: "My availability" };

export default async function AvailabilityPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayKey();
  const week = startOfWeek(isDateKey(sp.week) ? sp.week : today);
  const end = addDays(week, 6);

  const [windows, bookings, templateRows, s] = await Promise.all([
    prisma.availabilityWindow.findMany({ where: { date: { gte: week, lte: end } }, orderBy: { startMinute: "asc" } }),
    prisma.booking.findMany({ where: { date: { gte: week, lte: end }, status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: { startMinute: "asc" } }),
    prisma.availabilityTemplate.findMany({ orderBy: { startMinute: "asc" } }),
    getSettings(),
  ]);

  const initial: Record<string, Range[]> = {};
  for (const w of windows) (initial[w.date] ??= []).push({ start: w.startMinute, end: w.endMinute });
  const chips: Record<string, { id: string; start: number; end: number; name: string; status: string }[]> = {};
  for (const b of bookings) (chips[b.date] ??= []).push({ id: b.id, start: b.startMinute, end: b.endMinute, name: b.customerName.split(" ")[0], status: b.status });
  const template: Range[][] = Array.from({ length: 7 }, (_, i) => templateRows.filter((t) => t.weekday === i).map((t) => ({ start: t.startMinute, end: t.endMinute })));

  return (
    <>
      <PageTitle
        title="My availability"
        description="Clients can only book times you open here. Set each week around uni — or save your usual week and stamp it on in one click."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <WeekEditor key={week} week={week} today={today} initial={initial} bookings={chips} hasTemplate={templateRows.length > 0} template={template} />

        <div className="space-y-6">
          <Card title="Fill weeks quickly" description={`Apply your usual week starting from w/c ${formatDayMonth(week)}.`}>
            <ActionForm action={applyTemplate.bind(null, week)} submitLabel="Apply usual week">
              <label className="block text-sm">
                <span className="label">How many weeks</span>
                <select name="weeks" defaultValue="4" className="field rounded-md">
                  {[1, 2, 4, 6, 8, 12].map((n) => (
                    <option key={n} value={n}>
                      {n} week{n === 1 ? "" : "s"}
                    </option>
                  ))}
                </select>
              </label>
              <Toggle name="overwrite" label="Replace days I've already set" hint="Off = only fills empty days." />
            </ActionForm>
          </Card>

          <Card title="Booking rules">
            <ul className="space-y-2 text-sm text-muted">
              <li>
                Time slots every <strong className="text-ink">{formatDuration(s.slotIntervalMinutes)}</strong>
              </li>
              <li>
                At least <strong className="text-ink">{s.minNoticeHours} hours</strong> notice
              </li>
              <li>
                Up to <strong className="text-ink">{s.maxAdvanceDays} days</strong> ahead
              </li>
              {s.bufferMinutes > 0 && (
                <li>
                  <strong className="text-ink">{s.bufferMinutes} min</strong> break between clients
                </li>
              )}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-muted">A service is only offered at a time if the whole appointment fits inside your open hours.</p>
            <Link href="/admin/settings#booking" className="mt-4 inline-block text-sm text-accent hover:underline">
              Change rules
            </Link>
          </Card>
        </div>
      </div>

      <Card className="mt-6" title="My usual week" description="Your typical open hours. Use it with “Use usual week” or “Apply usual week” — it doesn't change anything on its own.">
        <TemplateEditor initial={template} />
      </Card>
    </>
  );
}
