export function formatPrice(pence: number, isFrom = false) {
  const pounds = pence / 100;
  const text = Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
  return isFrom ? `from ${text}` : text;
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  const hours = `${h} hr${h === 1 ? "" : "s"}`;
  return m ? `${hours} ${m} min` : hours;
}

/** "£12.50" / "12.5" / "12" → pence. Returns null if not a valid amount. */
export function parsePriceToPence(input: string) {
  const cleaned = input.replace(/[£,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

/** Digits only, with UK numbers normalised to the 44 country code. */
export function toInternationalNumber(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `44${digits.slice(1)}`;
  return digits;
}

export function whatsappLink(phone: string, text?: string) {
  const n = toInternationalNumber(phone);
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

export function instagramUrl(handle: string) {
  const h = handle.trim();
  if (!h) return null;
  if (/^https?:\/\//.test(h)) return h;
  return `https://instagram.com/${h.replace(/^@/, "")}`;
}

export function tiktokUrl(handle: string) {
  const h = handle.trim();
  if (!h) return null;
  if (/^https?:\/\//.test(h)) return h;
  return `https://www.tiktok.com/@${h.replace(/^@/, "")}`;
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "category"
  );
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** "Jade Morgan" → "Jade M." for public display. */
export function shortName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
