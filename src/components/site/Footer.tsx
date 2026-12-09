import Link from "next/link";
import type { Settings } from "@/lib/settings";
import { instagramUrl, telLink, tiktokUrl, whatsappLink } from "@/lib/format";
import { NAV } from "./Header";

export function Footer({ s }: { s: Settings }) {
  const contact = [
    s.phone && { label: s.phone, href: telLink(s.phone) },
    s.email && { label: s.email, href: `mailto:${s.email}` },
    s.whatsapp && { label: "WhatsApp", href: whatsappLink(s.whatsapp) },
    s.instagram && { label: "Instagram", href: instagramUrl(s.instagram) },
    s.tiktok && { label: "TikTok", href: tiktokUrl(s.tiktok) },
  ].filter(Boolean) as { label: string; href: string | null }[];

  return (
    <footer className="bg-deep text-deep-ink">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] lg:py-20">
        <div>
          <p className="font-display text-3xl">{s.businessName}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-deep-ink/70">{s.tagline}</p>
          {s.locationArea && <p className="mt-6 text-sm text-deep-ink/70">{s.locationArea}</p>}
          <Link href="/book" className="btn mt-8 border border-deep-ink/30 px-5 py-3 text-deep-ink hover:border-deep-ink">
            Book an appointment
          </Link>
        </div>
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.2em] text-deep-ink/50">Explore</p>
          <ul className="mt-5 space-y-3 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-deep-ink/80 hover:text-deep-ink">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.2em] text-deep-ink/50">Get in touch</p>
          <ul className="mt-5 space-y-3 text-sm">
            {contact.length === 0 && <li className="text-deep-ink/60">Message me through the booking form.</li>}
            {contact.map((c) => (
              <li key={c.label}>
                {c.href ? (
                  <a href={c.href} className="text-deep-ink/80 hover:text-deep-ink" target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                    {c.label}
                  </a>
                ) : (
                  c.label
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-deep-ink/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-deep-ink/50 sm:px-8">
          <p>
            © {new Date().getFullYear()} {s.businessName}
          </p>
          <Link href="/admin" className="hover:text-deep-ink/80">
            Owner login
          </Link>
        </div>
      </div>
    </footer>
  );
}
