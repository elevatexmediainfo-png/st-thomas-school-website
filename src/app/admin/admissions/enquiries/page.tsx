import Link from "next/link";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { enquiryStatusLabels, enquiryStatuses, enquiryWhere, type EnquiryFilters } from "@/lib/enquiries";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";
import { telHref } from "@/lib/site";
import { addEnquiryNote, deleteEnquiryAction, updateEnquiryStatusAction } from "./actions";

const PAGE_SIZE = 25;

export default async function AdmissionsEnquiriesPage({ searchParams }: { searchParams: Promise<EnquiryFilters & { page?: string; view?: string; result?: string; error?: string }> }) {
  await requireAdmin("enquiries");
  const query = await searchParams;
  const filters: EnquiryFilters = { q: query.q, status: query.status, className: query.className, from: query.from, to: query.to };
  const where = enquiryWhere(filters);
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const [enquiries, total, counts, classes, viewed] = await Promise.all([
    prisma.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { _count: { select: { notes: true } } } }),
    prisma.enquiry.count({ where }),
    prisma.enquiry.groupBy({ by: ["status"], _count: true }),
    prisma.enquiry.findMany({ distinct: ["classApplyingFor"], select: { classApplyingFor: true }, orderBy: { classApplyingFor: "asc" } }),
    query.view ? prisma.enquiry.findUnique({ where: { id: query.view }, include: { notes: { orderBy: { createdAt: "desc" } } } }) : null,
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (extra: Record<string, string | number | undefined>) => new URLSearchParams(Object.entries({ ...filters, ...extra }).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  const countFor = (status: string) => counts.find((c) => c.status === status)?._count ?? 0;

  return <AdminShell title="Admission Enquiries" description="Private enquiries from families. Only signed-in staff with admissions access can see them.">
    <AdminFeedback result={query.result} error={query.error} />
    <div className="admin-stat-grid" style={{ margin: "24px auto 0", maxWidth: 1176 }}>{enquiryStatuses.map(([value, label]) => <Link key={value} className="admin-stat-card" href={`/admin/admissions/enquiries?status=${value}`}><span>{label}</span><strong>{countFor(value)}</strong></Link>)}</div>

    {viewed && <section className="admin-card" id="enquiry">
      <div className="admin-toolbar" style={{ padding: 0 }}><h2>Enquiry from {viewed.applicantName}</h2><Link className="admin-link-button" href={`/admin/admissions/enquiries?${qs({ page })}`}>Close</Link></div>
      <div className="admin-two-column" style={{ padding: 0 }}>
        <div>
          <dl className="admin-detail-list">
            <dt>Received</dt><dd>{formatSchoolDateTime(viewed.createdAt)}</dd>
            <dt>Parent / guardian</dt><dd>{viewed.applicantName}</dd>
            <dt>Student</dt><dd>{viewed.studentName ?? "—"}</dd>
            <dt>Class</dt><dd>{viewed.classApplyingFor ?? "—"}</dd>
            <dt>Phone</dt><dd><a href={telHref(viewed.phone)}>{viewed.phone}</a></dd>
            <dt>Email</dt><dd>{viewed.email ? <a href={`mailto:${viewed.email}`}>{viewed.email}</a> : "—"}</dd>
            <dt>Message</dt><dd style={{ whiteSpace: "pre-wrap" }}>{viewed.message}</dd>
          </dl>
          <form className="admin-form" action={updateEnquiryStatusAction}>
            <input type="hidden" name="id" value={viewed.id} />
            <label>Status<select name="status" defaultValue={viewed.status}>{enquiryStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <div className="admin-form-actions"><SubmitButton>Update status</SubmitButton></div>
          </form>
          <AdminDeleteButton action={deleteEnquiryAction} id={viewed.id} label={`the enquiry from ${viewed.applicantName}`} />
        </div>
        <div>
          <h3>Internal notes</h3>
          <form className="admin-form" action={addEnquiryNote}><input type="hidden" name="id" value={viewed.id} /><label>Add a note (staff only)<textarea name="note" rows={3} maxLength={2000} required /></label><div className="admin-form-actions"><SubmitButton>Add note</SubmitButton></div></form>
          {viewed.notes.length ? <ul className="admin-notes">{viewed.notes.map((note) => <li key={note.id}>{note.body}<small>{note.authorName ?? "Staff"} · {formatSchoolDateTime(note.createdAt)}</small></li>)}</ul> : <p className="admin-form-note">No notes yet.</p>}
        </div>
      </div>
    </section>}

    <form className="admin-filter-bar" method="get">
      <label>Search<input name="q" defaultValue={filters.q} placeholder="Name, phone, email or message" /></label>
      <label>Status<select name="status" defaultValue={filters.status ?? ""}><option value="">All</option>{enquiryStatuses.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label>Class<select name="className" defaultValue={filters.className ?? ""}><option value="">All classes</option>{classes.map((c) => <option key={c.classApplyingFor ?? "__none"} value={c.classApplyingFor ?? "__none"}>{c.classApplyingFor ?? "Not given"}</option>)}</select></label>
      <label>From<input type="date" name="from" defaultValue={filters.from} /></label>
      <label>To<input type="date" name="to" defaultValue={filters.to} /></label>
      <button className="button button-dark" type="submit">Filter</button>
      <Link className="admin-link-button" href="/admin/admissions/enquiries">Clear</Link>
      <a className="button button-outline-dark" href={`/admin/admissions/enquiries/export?${qs({})}`}>Export CSV</a>
    </form>

    <section className="admin-card">
      <p className="admin-form-note">{total} enquir{total === 1 ? "y" : "ies"}</p>
      {enquiries.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Received</th><th>Parent / student</th><th>Contact</th><th>Class</th><th>Status</th><th></th></tr></thead><tbody>{enquiries.map((e) => <tr key={e.id}>
        <td>{formatSchoolDateTime(e.createdAt)}</td>
        <td><strong>{e.applicantName}</strong><small>{e.studentName ?? ""}</small></td>
        <td>{e.phone}{e.email && <small>{e.email}</small>}</td>
        <td>{e.classApplyingFor ?? "—"}</td>
        <td><span className={`admin-status-pill ${e.status === "NEW" ? "is-new" : e.status === "CONVERTED" ? "is-published" : ""}`}>{enquiryStatusLabels[e.status]}</span>{e._count.notes > 0 && <small>{e._count.notes} note{e._count.notes === 1 ? "" : "s"}</small>}</td>
        <td><Link className="admin-link-button" href={`/admin/admissions/enquiries?${qs({ page, view: e.id })}#enquiry`}>Open</Link></td>
      </tr>)}</tbody></table></div> : <AdminTableEmpty message={total === 0 && !Object.values(filters).some(Boolean) ? "No admission enquiries have been received yet." : "No enquiries match your filters."} />}
      {pages > 1 && <nav className="admin-pagination" aria-label="Enquiry pages">{page > 1 && <Link className="admin-link-button" href={`/admin/admissions/enquiries?${qs({ page: page - 1 })}`}>← Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="admin-link-button" href={`/admin/admissions/enquiries?${qs({ page: page + 1 })}`}>Next →</Link>}</nav>}
    </section>
  </AdminShell>;
}
