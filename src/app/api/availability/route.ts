import { NextResponse, type NextRequest } from "next/server";
import { getMonthSlots } from "@/lib/availability";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { isMonthKey } from "@/lib/time";

/** Free start times for every day of a month, for one service. */
export async function GET(req: NextRequest) {
  const serviceId = req.nextUrl.searchParams.get("serviceId");
  const month = req.nextUrl.searchParams.get("month");
  if (!serviceId || !isMonthKey(month)) {
    return NextResponse.json({ error: "serviceId and month (YYYY-MM) are required" }, { status: 400 });
  }

  const service = await prisma.service.findFirst({
    where: { id: serviceId, isVisible: true, isBookable: true, category: { isVisible: true } },
    select: { durationMinutes: true },
  });
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });

  const days = await getMonthSlots(month, service.durationMinutes, await getSettings());
  return NextResponse.json({ month, days }, { headers: { "Cache-Control": "no-store" } });
}
