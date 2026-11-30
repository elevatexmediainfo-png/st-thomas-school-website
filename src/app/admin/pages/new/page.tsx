import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { PageForm } from "@/components/admin-page-form";
import { requireAdmin } from "@/lib/admin-auth";

export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("content");
  const { error } = await searchParams;
  return <AdminShell title="New page" description="Write the page, then Publish it or save it as a draft.">
    <AdminFeedback error={error} />
    <section className="admin-card"><Link className="admin-link-button" href="/admin/pages">← All pages</Link><PageForm page={{ status: "DRAFT" }} /></section>
  </AdminShell>;
}
