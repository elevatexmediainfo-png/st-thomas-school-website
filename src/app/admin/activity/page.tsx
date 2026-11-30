import Link from "next/link";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";

const PAGE_SIZE = 50;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ entity?: string; actor?: string; page?: string }> }) {
  await requireAdmin("users");
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const where = { ...(query.entity ? { entity: query.entity } : {}), ...(query.actor ? { actorEmail: query.actor } : {}) };
  const [logs, total, entities, actors] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } }),
    prisma.auditLog.findMany({ distinct: ["actorEmail"], select: { actorEmail: true }, orderBy: { actorEmail: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (p: number) => new URLSearchParams(Object.entries({ entity: query.entity, actor: query.actor, page: String(p) }).filter(([, v]) => v) as [string, string][]).toString();
  return <AdminShell title="Activity Log" description="A record of important changes made in the admin panel (who, what and when).">
    <form className="admin-filter-bar" method="get">
      <label>Area<select name="entity" defaultValue={query.entity ?? ""}><option value="">All</option>{entities.map((e) => <option key={e.entity} value={e.entity}>{e.entity}</option>)}</select></label>
      <label>Person<select name="actor" defaultValue={query.actor ?? ""}><option value="">Everyone</option>{actors.filter((a) => a.actorEmail).map((a) => <option key={a.actorEmail!} value={a.actorEmail!}>{a.actorEmail}</option>)}</select></label>
      <button className="button button-dark" type="submit">Filter</button>
      <Link className="admin-link-button" href="/admin/activity">Clear</Link>
    </form>
    <section className="admin-card">
      {logs.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>When (IST)</th><th>Who</th><th>Action</th><th>Area</th><th>Details</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td>{formatSchoolDateTime(log.createdAt)}</td><td>{log.actorEmail ?? "System"}</td><td>{log.action}</td><td>{log.entity}</td><td>{log.summary ?? ""}</td></tr>)}</tbody></table></div> : <AdminTableEmpty message="No activity recorded yet." />}
      {pages > 1 && <nav className="admin-pagination" aria-label="Activity pages">{page > 1 && <Link className="admin-link-button" href={`/admin/activity?${qs(page - 1)}`}>← Newer</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="admin-link-button" href={`/admin/activity?${qs(page + 1)}`}>Older →</Link>}</nav>}
    </section>
  </AdminShell>;
}
