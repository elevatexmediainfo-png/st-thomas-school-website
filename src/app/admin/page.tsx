import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { canAccess, requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";
import { liveNoticeWhere, livePageWhere } from "@/lib/visibility";
import { groupEventsBySchedule } from "@/lib/event-schedule";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const actor = await requireAdmin("enquiries"); // every role can open the dashboard
  const { error } = await searchParams;
  const content = canAccess(actor.role, "content");
  const now = new Date();
  const [pages, faculty, news, notices, events, albums, photos, mediaFiles, enquiries, pending, recentEnquiries, activity, homeHidden] = await Promise.all([
    prisma.page.count({ where: livePageWhere(now) }),
    prisma.facultyMember.count({ where: { status: "PUBLISHED" } }),
    prisma.notice.count({ where: liveNoticeWhere("NEWS", now) }),
    prisma.notice.count({ where: liveNoticeWhere("NOTICE", now) }),
    prisma.event.findMany({ where: { publication: "PUBLISHED" }, select: { eventDate: true, endDate: true, status: true } }),
    prisma.galleryAlbum.count({ where: { status: "PUBLISHED" } }),
    prisma.galleryPhoto.count({ where: { status: "PUBLISHED" } }),
    prisma.mediaAsset.count(),
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, applicantName: true, classApplyingFor: true, status: true, createdAt: true } }),
    canAccess(actor.role, "users") ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : prisma.auditLog.findMany({ where: { actorId: actor.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.homeSection.count({ where: { enabled: false } }),
  ]);
  const groups = groupEventsBySchedule(events, now);
  const stats: [string, number, string, boolean][] = [
    ["Published pages", pages, "/admin/pages", content],
    ["Faculty & staff", faculty, "/admin/faculty", content],
    ["News articles (live)", news, "/admin/news", content],
    ["Notices (live)", notices, "/admin/notices", content],
    ["Upcoming / ongoing events", groups.upcoming.length + groups.today.length, "/admin/events", content],
    ["Gallery albums", albums, "/admin/gallery", content],
    ["Gallery photos", photos, "/admin/gallery", content],
    ["Media library files", mediaFiles, "/admin/media", content],
    ["Admission enquiries", enquiries, "/admin/admissions/enquiries", true],
    ["New (pending) enquiries", pending, "/admin/admissions/enquiries?status=NEW", true],
  ];
  const quick: [string, string, boolean][] = [
    ["Add a notice", "/admin/notices/new", content], ["Add news", "/admin/news/new", content], ["Add an event", "/admin/events/new", content],
    ["Upload photos", "/admin/gallery", content], ["Upload a PDF", "/admin/downloads/new", content], ["Edit homepage", "/admin/home-builder", content],
    ["Edit admissions", "/admin/admissions", true], ["View enquiries", "/admin/admissions/enquiries", true],
  ];
  return <AdminShell title="Dashboard" description={`Welcome, ${actor.name}.`}>
    {error === "forbidden" && <p className="admin-feedback is-error" role="alert">Your account does not have access to that page.</p>}
    {pending > 0 && <p className="admin-feedback is-warning" style={{ margin: "24px auto 0", maxWidth: 1176 }}>{pending} new admission enquir{pending === 1 ? "y is" : "ies are"} waiting. <Link href="/admin/admissions/enquiries?status=NEW">Review now →</Link></p>}
    <section className="admin-card"><h2>Quick actions</h2><div className="admin-row-actions">{quick.filter(([, , show]) => show).map(([label, href]) => <Link key={href} className="button button-outline-dark" href={href}>{label}</Link>)}</div></section>
    <div className="admin-stat-grid" style={{ margin: "0 auto", maxWidth: 1176 }}>{stats.filter(([, , , show]) => show).map(([label, value, href]) => <Link key={label} className="admin-stat-card" href={href}><span>{label}</span><strong>{value}</strong></Link>)}</div>
    {content && homeHidden > 0 && <p className="admin-form-note" style={{ margin: "12px auto 0", maxWidth: 1176, padding: "0 24px" }}>{homeHidden} homepage section{homeHidden === 1 ? " is" : "s are"} hidden. <Link href="/admin/home-builder">Homepage Builder</Link></p>}
    <div className="admin-two-column">
      <section className="admin-card"><h2>Latest enquiries</h2>{recentEnquiries.length ? <ul className="admin-notes">{recentEnquiries.map((e) => <li key={e.id}><Link href={`/admin/admissions/enquiries?view=${e.id}#enquiry`}><strong>{e.applicantName}</strong></Link>{e.classApplyingFor ? ` · ${e.classApplyingFor}` : ""}<small>{e.status} · {formatSchoolDateTime(e.createdAt)}</small></li>)}</ul> : <p className="admin-form-note">No enquiries yet.</p>}</section>
      <section className="admin-card"><h2>Recent activity</h2>{activity.length ? <ul className="admin-notes">{activity.map((log) => <li key={log.id}>{log.action} · {log.entity}{log.summary ? ` — ${log.summary}` : ""}<small>{log.actorEmail ?? "System"} · {formatSchoolDateTime(log.createdAt)}</small></li>)}</ul> : <p className="admin-form-note">No activity recorded yet.</p>}{canAccess(actor.role, "users") && <Link className="admin-link-button" href="/admin/activity">Full activity log →</Link>}</section>
    </div>
  </AdminShell>;
}
