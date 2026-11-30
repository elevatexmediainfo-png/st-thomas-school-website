import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { PageForm, type PageFormValue } from "@/components/admin-page-form";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { publicationLabels } from "@/lib/visibility";

export default async function EditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ result?: string; error?: string }> }) {
  await requireAdmin("content");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();
  // Show the pending draft revision in the editor when one exists.
  const draft = page.draft && typeof page.draft === "object" ? page.draft as Partial<PageFormValue> : null;
  const value: PageFormValue = { ...page, ...(draft ?? {}), id: page.id, status: page.status, publishAt: page.publishAt };
  const isLive = page.status === "PUBLISHED" || page.status === "SCHEDULED";
  return <AdminShell title={`Edit page: ${page.title}`} description={`Status: ${publicationLabels[page.status]}${isLive ? ` · live at /pages/${page.slug}` : ""}`}>
    <AdminFeedback result={query.result} error={query.error} />
    {draft && <p className="admin-feedback is-warning" style={{ margin: "24px auto 0", maxWidth: 1176 }}>This page has unpublished changes. Visitors still see the published version until you press Publish.</p>}
    <section className="admin-card"><div className="admin-row-actions"><Link className="admin-link-button" href="/admin/pages">← All pages</Link>{isLive && <Link className="admin-link-button" href={`/pages/${page.slug}`} target="_blank">View live page ↗</Link>}</div><PageForm page={value} /></section>
  </AdminShell>;
}
