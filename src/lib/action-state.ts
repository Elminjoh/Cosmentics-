export type ActionState = { ok: true; message?: string } | { ok: false; error: string } | undefined;

export const ok = (message?: string): ActionState => ({ ok: true, message });
export const fail = (error: string): ActionState => ({ ok: false, error });

export function str(fd: FormData, key: string, max = 5000) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function bool(fd: FormData, key: string) {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}

export function int(fd: FormData, key: string, fallback: number, min = -Infinity, max = Infinity) {
  const n = Number(fd.get(key));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
