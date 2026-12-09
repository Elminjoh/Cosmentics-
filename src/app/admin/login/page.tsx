import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Owner login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const [{ next }, s] = await Promise.all([searchParams, getSettings()]);
  return (
    <div className="admin-theme grid min-h-screen place-items-center bg-bg px-5">
      <div className="w-full max-w-sm">
        <p className="text-center font-display text-3xl text-ink">{s.businessName}</p>
        <div className="mt-8 rounded-md border border-line bg-surface p-7">
          <h1 className="text-lg font-semibold">Owner login</h1>
          <p className="mt-1 text-sm text-muted">Manage bookings, availability and your website.</p>
          <LoginForm next={next ?? ""} />
        </div>
      </div>
    </div>
  );
}
