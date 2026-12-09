import Link from "next/link";
import { MobileMenu } from "./MobileMenu";

export const NAV = [
  { href: "/services", label: "Services & prices" },
  { href: "/gallery", label: "Gallery" },
  { href: "/reviews", label: "Reviews" },
  { href: "/faq", label: "FAQs" },
  { href: "/policies", label: "Policies" },
];

export function Header({ businessName }: { businessName: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8 lg:h-20">
        <Link href="/" className="font-display text-xl tracking-tight text-ink sm:text-2xl">
          {businessName}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-muted transition-colors hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/book" className="btn-primary hidden px-5 py-2.5 sm:inline-flex">
            Book now
          </Link>
          <MobileMenu items={NAV} />
        </div>
      </div>
    </header>
  );
}
