// Curated looks Chelsey can switch between from the admin panel. Each palette
// is checked for readable contrast; the accent can be overridden.

export type Palette = {
  label: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  deep: string; // dark band background (CTA, footer)
  deepInk: string;
};

export const PALETTES: Record<string, Palette> = {
  ivory: {
    label: "Ivory & Bronze",
    bg: "#FAF8F4",
    surface: "#FFFFFF",
    ink: "#1D2621",
    muted: "#59615C",
    line: "#E7E2D8",
    accent: "#8A6837",
    deep: "#1D2621",
    deepInk: "#F4EFE6",
  },
  blush: {
    label: "Blush & Espresso",
    bg: "#FBF4F0",
    surface: "#FFFFFF",
    ink: "#2B1C16",
    muted: "#6A5A53",
    line: "#EEDFD6",
    accent: "#A65A4C",
    deep: "#2B1C16",
    deepInk: "#F8EAE3",
  },
  sage: {
    label: "Sage & Cream",
    bg: "#F6F5EE",
    surface: "#FFFFFF",
    ink: "#1E2A23",
    muted: "#56635A",
    line: "#E1E3D5",
    accent: "#56704F",
    deep: "#24332A",
    deepInk: "#EEF0E6",
  },
  plum: {
    label: "Plum & Pearl",
    bg: "#F9F6F8",
    surface: "#FFFFFF",
    ink: "#281A27",
    muted: "#665764",
    line: "#EADFE7",
    accent: "#7B3D6C",
    deep: "#2E1D2C",
    deepInk: "#F5EAF2",
  },
  noir: {
    label: "Noir & Gold",
    bg: "#131211",
    surface: "#1C1A18",
    ink: "#F2EDE4",
    muted: "#ABA396",
    line: "#2F2B27",
    accent: "#CBA65E",
    deep: "#0B0A09",
    deepInk: "#F2EDE4",
  },
};

export const FONT_PAIRINGS: Record<string, { label: string; display: string; sans: string; sample: string }> = {
  editorial: { label: "Editorial", display: "var(--font-fraunces)", sans: "var(--font-inter)", sample: "Fraunces + Inter" },
  classic: { label: "Classic", display: "var(--font-playfair)", sans: "var(--font-manrope)", sample: "Playfair + Manrope" },
  modern: { label: "Modern", display: "var(--font-dmserif)", sans: "var(--font-dmsans)", sample: "DM Serif + DM Sans" },
};

export const HOME_SECTIONS: Record<string, string> = {
  hero: "Hero (top banner)",
  intro: "About me",
  services: "Services preview",
  gallery: "Gallery preview",
  reviews: "Reviews",
  faq: "FAQs",
  cta: "Book now banner",
};

export function isHexColor(s: string) {
  return /^#[0-9a-fA-F]{6}$/.test(s);
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** CSS custom properties for the chosen look. */
export function themeVars(paletteKey: string, accentOverride: string, fontKey: string): Record<string, string> {
  const p = PALETTES[paletteKey] ?? PALETTES.ivory;
  const f = FONT_PAIRINGS[fontKey] ?? FONT_PAIRINGS.editorial;
  const accent = isHexColor(accentOverride) ? accentOverride : p.accent;
  const accentInk = contrastRatio(accent, "#FFFFFF") >= 3 ? "#FFFFFF" : "#141414";
  return {
    "--c-bg": p.bg,
    "--c-surface": p.surface,
    "--c-ink": p.ink,
    "--c-muted": p.muted,
    "--c-line": p.line,
    "--c-accent": accent,
    "--c-accent-ink": accentInk,
    "--c-deep": p.deep,
    "--c-deep-ink": p.deepInk,
    "--f-display": f.display,
    "--f-sans": f.sans,
  };
}
