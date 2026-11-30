// Date handling for admin forms and public display, always in the school's time zone (IST, UTC+05:30, no DST).
export const SCHOOL_TZ = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

// "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" from an <input> is school-local time; convert to a real instant.
export function parseSchoolDate(value: FormDataEntryValue | null, { endOfDay = false } = {}): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim();
  let iso: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) iso = `${raw}T${endOfDay ? "23:59:59" : "00:00:00"}${IST_OFFSET}`;
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(raw)) iso = `${raw.length === 16 ? `${raw}:00` : raw}${IST_OFFSET}`;
  else return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parts(date: Date) {
  const formatted = new Intl.DateTimeFormat("en-CA", { timeZone: SCHOOL_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const get = (type: string) => formatted.find((part) => part.type === type)?.value ?? "";
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute") };
}

// Values for <input type="date"> / <input type="datetime-local"> in school time.
export function toDateInput(date: Date | null | undefined) {
  if (!date) return "";
  const p = parts(date);
  return `${p.y}-${p.m}-${p.d}`;
}

export function toDateTimeInput(date: Date | null | undefined) {
  if (!date) return "";
  const p = parts(date);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

export function formatSchoolDate(date: Date | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: SCHOOL_TZ, ...options }).format(date);
}

export function formatSchoolDateTime(date: Date | null | undefined) {
  return formatSchoolDate(date, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}
