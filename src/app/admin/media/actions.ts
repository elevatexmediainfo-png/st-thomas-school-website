"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { optional, text } from "@/lib/form";
import { findMediaReferences } from "@/lib/media-cleanup";
import { getMediaStorage } from "@/lib/media-storage";
import { prisma } from "@/lib/prisma";

export async function updateMediaDetails(form: FormData) {
  const actor = await requireAdmin("media");
  const id = text(form, "id", 64);
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) redirect("/admin/media?error=not-found");
  await prisma.mediaAsset.update({ where: { id }, data: { title: optional(form, "title", 160), altText: optional(form, "altText", 240) } });
  await logAudit(actor, "update", "MediaAsset", id, asset.fileName);
  redirect(`/admin/media?view=${id}&result=saved`);
}

// Deletes only when no website content still uses the file.
export async function deleteMediaAsset(form: FormData) {
  const actor = await requireAdmin("media");
  const id = text(form, "id", 64);
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) redirect("/admin/media?error=not-found");
  const usedBy = await findMediaReferences(asset.key);
  if (usedBy.length) redirect(`/admin/media?view=${id}&error=in-use`);
  const storage = getMediaStorage();
  if (storage) {
    try { await storage.delete(asset.key); } catch { redirect(`/admin/media?view=${id}&error=provider`); }
  }
  await prisma.mediaAsset.delete({ where: { id } });
  await logAudit(actor, "delete", "MediaAsset", id, asset.fileName);
  revalidatePath("/admin/media");
  redirect("/admin/media?result=deleted");
}
