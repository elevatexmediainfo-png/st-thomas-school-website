import Link from "next/link";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";
import { publicationLabels } from "@/lib/visibility";
import { deletePage, setPageStatus } from "./actions";

export default async function PagesAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; result?: string; error?: string }> }) {
  await requireAdmin("content");
  const query = await searchParams;
  const q = query.q?.trim().slice(0, 100);
  const status = query.status && query.status in publicationLabels ? query.status as "DRAFT" : undefined;
  const pages = await prisma.page.findMany({ where: { ...(status ? { status } : {}), ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {}) }, orderBy: { updatedAt: "desc" } });
  return <AdminShell title="Pages" description="Create extra pages (for example School Rules or Transport) with formatted text, images and videos.">
    <AdminFeedback result={query.result} error={query.error} />
    <form className="admin-filter-bar" method="get">
      <label>Search<input name="q" defaultValue={q} placeholder="Title or address" /></label>
      <label>Status<select name="status" defaultValue={status ?? ""}><option value="">All</option>{Object.entries(publicationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="button button-dark" type="submit">Filter</button>
      <Link className="button button-outline-dark" href="/admin/pages/new">New page</Link>
    </form>
    <section className="admin-card">
      {pages.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Page</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead><tbody>{pages.map((page) => <tr key={page.id}>
        <td><strong>{page.title}</strong><small>/pages/{page.slug}</small></td>
        <td><span className={`admin-status-pill is-${page.status.toLowerCase()}`}>{publicationLabels[page.status]}</span>{page.status === "SCHEDULED" && page.publishAt && <small>{formatSchoolDateTime(page.publishAt)}</small>}{page.draft ? <small>Unpublished changes</small> : null}</td>
        <td>{formatSchoolDateTime(page.updatedAt)}</td>
        <td><div className="admin-row-actions"><Link className="admin-link-button" href={`/admin/pages/${page.id}`}>Edit</Link><Link className="admin-link-button" href={`/admin/pages/${page.id}/preview`} target="_blank">Preview</Link>{page.status === "PUBLISHED" ? <form action={setPageStatus}><input type="hidden" name="id" value={page.id} /><input type="hidden" name="status" value="UNPUBLISHED" /><button className="admin-link-button" type="submit">Unpublish</button></form> : <form action={setPageStatus}><input type="hidden" name="id" value={page.id} /><input type="hidden" name="status" value="PUBLISHED" /><button className="admin-link-button" type="submit">Publish</button></form>}{page.status !== "ARCHIVED" && <form action={setPageStatus}><input type="hidden" name="id" value={page.id} /><input type="hidden" name="status" value="ARCHIVED" /><button className="admin-link-button" type="submit">Archive</button></form>}<AdminDeleteButton action={deletePage} id={page.id} label={`the page "${page.title}"`} /></div></td>
      </tr>)}</tbody></table></div> : <AdminTableEmpty message={q || status ? "No pages match your filters." : "Create your first page with the New page button."} />}
    </section>
  </AdminShell>;
}
