"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  Clock,
  ExternalLink,
  HelpCircle,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  ScrollText,
  Settings,
  Star,
  Tags,
  X,
} from "lucide-react";
import { logout } from "@/app/admin/login/actions";

const GROUPS = [
  {
    label: "Bookings",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, badge: "bookings" as const },
      { href: "/admin/calendar", label: "Calendar", icon: CalendarDays },
      { href: "/admin/availability", label: "My availability", icon: Clock },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/admin/services", label: "Services & prices", icon: Tags },
      { href: "/admin/gallery", label: "Gallery", icon: Images },
      { href: "/admin/reviews", label: "Reviews", icon: Star, badge: "reviews" as const },
      { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
      { href: "/admin/policies", label: "Policies", icon: ScrollText },
      { href: "/admin/site", label: "Look & content", icon: Palette },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AdminNav({ businessName, counts }: { businessName: string; counts: { bookings: number; reviews: number } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const nav = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <Link href="/admin" className="block font-display text-xl leading-tight text-ink">
          {businessName}
        </Link>
        <p className="mt-0.5 text-xs text-muted">Admin</p>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="px-3 pb-2 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-muted/80">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = "exact" in item && item.exact ? pathname === item.href : pathname.startsWith(item.href);
                const badge = "badge" in item && item.badge ? counts[item.badge] : 0;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${
                        active ? "bg-ink text-bg" : "text-ink/80 hover:bg-line/50 hover:text-ink"
                      }`}
                    >
                      <Icon size={17} strokeWidth={1.75} />
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 && (
                        <span className={`min-w-5 rounded-full px-1.5 text-center text-xs font-semibold ${active ? "bg-bg text-ink" : "bg-amber-500 text-white"}`}>{badge}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="space-y-0.5 border-t border-line p-3">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-ink/80 hover:bg-line/50">
          <ExternalLink size={17} strokeWidth={1.75} /> View website
        </a>
        <form action={logout}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-ink/80 hover:bg-line/50">
            <LogOut size={17} strokeWidth={1.75} /> Log out
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">{nav}</aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Link href="/admin" className="font-display text-lg">
          {businessName}
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="relative grid h-10 w-10 place-items-center" aria-label="Open menu">
          <Menu size={22} strokeWidth={1.5} />
          {counts.bookings + counts.reviews > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-amber-500" />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface shadow-xl">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-5 grid h-9 w-9 place-items-center" aria-label="Close menu">
              <X size={20} />
            </button>
            {nav}
          </div>
        </div>
      )}
    </>
  );
}
