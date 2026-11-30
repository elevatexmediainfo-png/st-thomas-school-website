"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { optional, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { parseSchoolDate } from "@/lib/school-time";
import { readPublication } from "@/lib/visibility";

const sizeLabel = (bytes: number) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// Only uploaded library documents (/files/...) or https links may be published.
function safeFileUrl(value: string) {
  if (/^\/files\/[a-z0-9]{10,40}\/[^\s]+$/i.test(value)) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

async function readDownload(form: FormData, back: string) {
  const title = text(form, "title", 200);
  const fileUrl = text(form, "fileUrl", 1000);
  if (!title || !fileUrl) redirect(`${back}?error=required`);
  if (!safeFileUrl(fileUrl)) redirect(`${back}?error=invalid-link`);
  const status = readPublication(form.get("status"), "DRAFT");
  const publishDate = parseSchoolDate(form.get("publishDate"));
  if (status === "SCHEDULED" && !publishDate) redirect(`${back}?error=required`);
  const category = text(form, "categoryOther", 120) || text(form, "category", 120) || "Other Documents";
  // Fill file details automatically from the Media Library when the file was uploaded there.
  const key = optional(form, "fileKey", 300);
  const asset = key ? await prisma.mediaAsset.findUnique({ where: { key } }) : null;
  return {
    title, category, fileUrl, status, publishDate,
    description: optional(form, "description", 2000),
    fileKey: asset ? asset.key : null,
    fileName: asset?.fileName ?? optional(form, "fileName", 160),
    fileType: asset ? (asset.mimeType === "application/pdf" ? "PDF" : asset.mimeType) : optional(form, "fileType", 40),
    fileSize: asset ? sizeLabel(asset.sizeBytes) : optional(form, "fileSize", 40),
  };
}

export async function saveDownload(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const back = id ? `/admin/downloads/${id}/edit` : "/admin/downloads/new";
  const data = await readDownload(form, back);
  if (id) {
    await prisma.download.update({ where: { id }, data });
    await logAudit(actor, "update", "Download", id, data.title);
  } else {
    const created = await prisma.download.create({ data });
    await logAudit(actor, "create", "Download", created.id, data.title);
  }
  revalidatePath("/admin/downloads");
  revalidatePath("/downloads");
  revalidatePath("/admissions");
  redirect(`/admin/downloads?result=${id ? "saved" : "created"}`);
}

export async function removeDownload(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const item = await prisma.download.findUnique({ where: { id }, select: { title: true } });
  if (!item) redirect("/admin/downloads?error=not-found");
  await prisma.download.delete({ where: { id } });
  await logAudit(actor, "delete", "Download", id, item.title);
  revalidatePath("/admin/downloads");
  revalidatePath("/downloads");
  redirect("/admin/downloads?result=deleted");
}
