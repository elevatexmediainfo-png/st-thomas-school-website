import Link from "next/link";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatSchoolDate } from "@/lib/school-time";
import { publicationLabels } from "@/lib/visibility";
import { removeDownload } from "./actions";

export default async function AdminDownloadsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const q = query.q?.trim().slice(0, 100);
  const status = query.status && query.status in publicationLabels ? query.status as "DRAFT" : undefined;
  const [items, categories] = await Promise.all([
    prisma.download.findMany({ where: { ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}), ...(query.category ? { category: query.category } : {}), ...(status ? { status } : {}) }, orderBy: [{ publishDate: "desc" }, { createdAt: "desc" }] }),
    prisma.download.findMany({ distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
  ]);
  return <AdminShell title="Downloads" description="PDF documents for visitors: admission forms, prospectus, calendars, circulars and more.">
    <AdminFeedback result={query.result} error={query.error} />
    <form className="admin-filter-bar" method="get">
      <label>Search<input name="q" defaultValue={q} /></label>
      <label>Category<select name="category" defaultValue={query.category ?? ""}><option value="">All</option>{categories.map((c) => <option key={c.category} value={c.category}>{c.category}</option>)}</select></label>
      <label>Status<select name="status" defaultValue={status ?? ""}><option value="">All</option>{Object.entries(publicationLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <button className="button button-dark" type="submit">Filter</button>
      <Link className="button button-outline-dark" href="/admin/downloads/new">Add document</Link>
    </form>
    <section className="admin-card">
      {items.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Document</th><th>Category</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}>
        <td><strong>{item.title}</strong><small>{[item.fileType, item.fileSize].filter(Boolean).join(" · ")}</small></td>
        <td>{item.category}</td>
        <td>{formatSchoolDate(item.publishDate) || "—"}</td>
        <td><span className={`admin-status-pill is-${item.status.toLowerCase()}`}>{publicationLabels[item.status]}</span></td>
        <td><div className="admin-row-actions"><Link className="admin-link-button" href={`/admin/downloads/${item.id}/edit`}>Edit</Link><a className="admin-link-button" href={item.fileUrl} target="_blank" rel="noopener noreferrer">Open</a><AdminDeleteButton action={removeDownload} id={item.id} label={`"${item.title}"`} /></div></td>
      </tr>)}</tbody></table></div> : <AdminTableEmpty message={q || status || query.category ? "No documents match your filters." : "No documents yet. Use Add document to upload a PDF."} />}
    </section>
  </AdminShell>;
}
