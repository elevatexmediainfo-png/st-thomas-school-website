"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { checkbox, linkOrNull, optional } from "@/lib/form";
import { removeReplacedMedia } from "@/lib/media-cleanup";
import { isSafeMediaReference } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";

// Site identity and global chrome (header, footer, announcement bar). Super administrators only.
export async function updateSchoolSettings(form: FormData) {
  const actor = await requireAdmin("settings");
  const schoolName = optional(form, "schoolName", 160);
  if (!schoolName) redirect("/admin/settings?error=required");
  const logoUrl = optional(form, "logoUrl", 1000), logoKey = optional(form, "logoKey", 300);
  const faviconUrl = optional(form, "faviconUrl", 1000), faviconKey = optional(form, "faviconKey", 300);
  const announcementLink = linkOrNull(form, "announcementLink");
  if (!isSafeMediaReference(logoUrl, logoKey) || !isSafeMediaReference(faviconUrl, faviconKey)) redirect("/admin/settings?error=invalid");
  if (!announcementLink.ok) redirect("/admin/settings?error=invalid-link");
  const previous = await prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { logoKey: true, faviconKey: true } });
  const data = {
    schoolName,
    tagline: optional(form, "tagline", 160),
    affiliationText: optional(form, "affiliationText", 200),
    logoUrl, logoKey, faviconUrl, faviconKey,
    footerText: optional(form, "footerText", 500),
    copyrightText: optional(form, "copyrightText", 200),
    announcementEnabled: checkbox(form, "announcementEnabled"),
    announcementText: optional(form, "announcementText", 300),
    announcementLink: announcementLink.value,
  };
  await prisma.schoolSetting.upsert({ where: { id: "school" }, create: { id: "school", ...data }, update: data });
  await removeReplacedMedia(previous?.logoKey ?? null, logoKey);
  await removeReplacedMedia(previous?.faviconKey ?? null, faviconKey);
  await logAudit(actor, "update", "SchoolSetting", "site-settings");
  revalidatePath("/", "layout");
  redirect("/admin/settings?result=saved");
}
