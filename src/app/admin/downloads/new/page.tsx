import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { DownloadForm } from "@/components/admin-download-form";
import { requireAdmin } from "@/lib/admin-auth";

export default async function NewDownloadPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("content");
  const { error } = await searchParams;
  return <AdminShell title="Add document" description="Upload a PDF for visitors to download."><AdminFeedback error={error} /><section className="admin-card"><DownloadForm /></section></AdminShell>;
}
