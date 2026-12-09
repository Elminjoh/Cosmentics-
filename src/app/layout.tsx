import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { DM_Sans, DM_Serif_Display, Fraunces, Inter, Manrope, Playfair_Display } from "next/font/google";
import { getSettings, siteUrl } from "@/lib/settings";
import { themeVars } from "@/lib/theme";
import "./globals.css";

// Every page reads live content from the database, so nothing is baked in at
// build time — Chelsey's edits show up immediately.
export const dynamic = "force-dynamic";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap", preload: false });
const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-dmserif", display: "swap", preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dmsans", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const description = s.tagline || s.heroSubtitle;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.businessName} — ${s.tagline}`, template: `%s · ${s.businessName}` },
    description,
    openGraph: { title: s.businessName, description, images: s.heroImage ? [s.heroImage] : undefined },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const vars = themeVars(s.palette, s.accentColor, s.fontPairing) as CSSProperties;
  const fontClasses = [fraunces, inter, playfair, manrope, dmSerif, dmSans].map((f) => f.variable).join(" ");

  return (
    <html lang="en-GB" className={fontClasses} style={vars}>
      <body className="min-h-screen bg-bg font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
