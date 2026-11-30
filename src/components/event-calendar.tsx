import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { schoolDayKey } from "@/lib/event-schedule";

type CalendarEntry = { key: string; title: string; href?: string; kind: "event" | "calendar"; start: string; end: string };

const monthLabel = (year: number, month: number) => new Date(Date.UTC(year, month, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const pad = (n: number) => String(n).padStart(2, "0");

// Month grid in school time (IST). Shows published events (spanning their full date range)
// and published School Calendar items such as holidays and examinations.
export async function EventCalendar({ month, basePath = "/events" }: { month?: string; basePath?: string }) {
  const today = schoolDayKey(new Date());
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  const year = match ? Number(match[1]) : Number(today.slice(0, 4));
  const monthIndex = match ? Math.min(11, Math.max(0, Number(match[2]) - 1)) : Number(today.slice(5, 7)) - 1;
  const first = `${year}-${pad(monthIndex + 1)}-01`;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const last = `${year}-${pad(monthIndex + 1)}-${pad(daysInMonth)}`;
  // Query a little wider than the month, then compare as IST day keys.
  const from = new Date(Date.UTC(year, monthIndex, 1) - 2 * 86400000);
  const to = new Date(Date.UTC(year, monthIndex + 1, 1) + 2 * 86400000);
  const [events, items] = await Promise.all([
    prisma.event.findMany({ where: { publication: "PUBLISHED", eventDate: { not: null, lt: to }, OR: [{ endDate: { gte: from } }, { endDate: null, eventDate: { gte: from } }] }, select: { id: true, slug: true, title: true, eventDate: true, endDate: true } }),
    prisma.schoolCalendarItem.findMany({ where: { status: "PUBLISHED", startDate: { lt: to }, OR: [{ endDate: { gte: from } }, { endDate: null, startDate: { gte: from } }] }, select: { id: true, title: true, startDate: true, endDate: true } }),
  ]);
  const entries: CalendarEntry[] = [
    ...events.map((e) => ({ key: `e${e.id}`, title: e.title, href: `/events/${e.slug}`, kind: "event" as const, start: schoolDayKey(e.eventDate!), end: schoolDayKey(e.endDate && e.endDate > e.eventDate! ? e.endDate : e.eventDate!) })),
    ...items.map((i) => ({ key: `c${i.id}`, title: i.title, kind: "calendar" as const, start: schoolDayKey(i.startDate), end: schoolDayKey(i.endDate && i.endDate > i.startDate ? i.endDate : i.startDate) })),
  ];
  const leading = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7; // weeks start on Monday
  const cells = [...Array(leading).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${year}-${pad(monthIndex + 1)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const prev = monthIndex === 0 ? `${year - 1}-12` : `${year}-${pad(monthIndex)}`;
  const next = monthIndex === 11 ? `${year + 1}-01` : `${year}-${pad(monthIndex + 2)}`;
  const inMonth = entries.filter((e) => e.end >= first && e.start <= last);
  return <div className="event-calendar">
    <div className="event-calendar-head"><Link href={`${basePath}?view=calendar&month=${prev}#calendar`} aria-label="Previous month">←</Link><h3 id="calendar">{monthLabel(year, monthIndex)}</h3><Link href={`${basePath}?view=calendar&month=${next}#calendar`} aria-label="Next month">→</Link></div>
    <div className="event-calendar-grid" role="grid" aria-labelledby="calendar">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div className="is-label" role="columnheader" key={d}>{d}</div>)}
      {cells.map((day, index) => day ? <div key={day} role="gridcell" className={day === today ? "is-today" : undefined}>
        <span className="event-calendar-day">{Number(day.slice(8))}</span>
        {inMonth.filter((e) => e.start <= day && e.end >= day).map((e) => e.href ? <Link key={e.key} href={e.href} title={e.title}>{e.title}</Link> : <a key={e.key} className="is-calendar-item" title={e.title}>{e.title}</a>)}
      </div> : <div key={`x${index}`} className="is-outside" aria-hidden="true" />)}
    </div>
    {inMonth.length === 0 && <p className="home-content-empty" style={{ padding: "16px 18px" }}>Nothing is scheduled this month.</p>}
    {inMonth.length > 0 && <ul className="event-calendar-agenda">{inMonth.sort((a, b) => a.start.localeCompare(b.start)).map((e) => <li key={e.key}><span>{new Date(`${e.start}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}{e.end !== e.start ? ` – ${new Date(`${e.end}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}` : ""}</span>{e.href ? <Link href={e.href}>{e.title}</Link> : <strong>{e.title}</strong>}</li>)}</ul>}
  </div>;
}
