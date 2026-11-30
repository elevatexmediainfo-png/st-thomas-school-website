import { safeHref } from "@/lib/rich-text";

// Small, strict FormData readers shared by admin server actions.
export const text = (form: FormData, key: string, max = 5000) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

export const optional = (form: FormData, key: string, max = 5000) => text(form, key, max) || null;

export const checkbox = (form: FormData, key: string) => form.get(key) === "on" || form.get(key) === "true";

export const integer = (form: FormData, key: string, fallback = 0) => {
  const value = Number.parseInt(text(form, key, 20), 10);
  return Number.isFinite(value) ? value : fallback;
};

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 100);
}

// Links typed by staff: site paths (/about), anchors (#x), https URLs, mailto:, tel:.
export function linkOrNull(form: FormData, key: string): { ok: true; value: string | null } | { ok: false } {
  const raw = text(form, key, 500);
  if (!raw) return { ok: true, value: null };
  const safe = safeHref(raw);
  return safe ? { ok: true, value: raw.startsWith("/") || raw.startsWith("#") ? raw : safe } : { ok: false };
}

export function httpsUrlOrNull(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try { return new URL(value).protocol === "https:" ? value : null; } catch { return null; }
}

export type CardItem = { title: string; description?: string; href?: string };

export function readItems(form: FormData, key: string): CardItem[] | null {
  try {
    const parsed: unknown = JSON.parse(text(form, key, 50000) || "[]");
    if (!Array.isArray(parsed)) return null;
    const items: CardItem[] = [];
    for (const raw of parsed.slice(0, 24)) {
      if (!raw || typeof raw !== "object") return null;
      const item = raw as Record<string, unknown>;
      const title = typeof item.title === "string" ? item.title.trim().slice(0, 120) : "";
      if (!title) continue;
      const description = typeof item.description === "string" ? item.description.trim().slice(0, 400) : "";
      const href = typeof item.href === "string" ? item.href.trim().slice(0, 300) : "";
      if (href && !safeHref(href)) return null;
      items.push({ title, ...(description ? { description } : {}), ...(href ? { href } : {}) });
    }
    return items;
  } catch {
    return null;
  }
}

export function readOrder(form: FormData) {
  return text(form, "order", 20000).split(",").map((id) => id.trim()).filter((id) => /^[a-zA-Z0-9_-]{1,64}$/.test(id));
}
