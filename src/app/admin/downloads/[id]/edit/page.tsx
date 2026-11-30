import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { DownloadForm } from "@/components/admin-download-form";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export default async function EditDownload({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("content");
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const item = await prisma.download.findUnique({ where: { id } });
  if (!item) notFound();
  return <AdminShell title="Edit document" description={item.title}><AdminFeedback error={error} /><section className="admin-card"><DownloadForm item={item} /></section></AdminShell>;
}
