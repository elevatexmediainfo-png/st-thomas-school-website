"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { checkbox, httpsUrlOrNull, optional, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { seoManagedPaths } from "@/lib/seo";

export async function saveGlobalSeo(form: FormData) {
  const actor = await requireAdmin("content");
  const ogImageUrl = optional(form, "ogImageUrl", 1000);
  const base = optional(form, "canonicalBaseUrl", 200);
  if ((ogImageUrl && !httpsUrlOrNull(ogImageUrl)) || (base && !/^https:\/\/[a-z0-9.-]+\/?$/i.test(base))) redirect("/admin/seo?error=invalid");
  const data = { seoTitle: optional(form, "seoTitle", 70), seoDescription: optional(form, "seoDescription", 200), seoKeywords: optional(form, "seoKeywords", 300), ogImageUrl, canonicalBaseUrl: base?.replace(/\/$/, "") ?? null, allowIndexing: checkbox(form, "allowIndexing") };
  await prisma.schoolSetting.upsert({ where: { id: "school" }, update: data, create: { id: "school", ...data } });
  await logAudit(actor, "update", "SEO", "global", data.allowIndexing ? "indexing on" : "indexing OFF");
  revalidatePath("/", "layout");
  redirect("/admin/seo?result=saved");
}

export async function savePageSeo(form: FormData) {
  const actor = await requireAdmin("content");
  const path = text(form, "path", 200);
  if (!seoManagedPaths.some((item) => item.path === path)) redirect("/admin/seo?error=invalid");
  const ogImageUrl = optional(form, "ogImageUrl", 1000);
  const canonicalUrl = optional(form, "canonicalUrl", 1000);
  if ((ogImageUrl && !httpsUrlOrNull(ogImageUrl)) || (canonicalUrl && !httpsUrlOrNull(canonicalUrl))) redirect(`/admin/seo?path=${encodeURIComponent(path)}&error=invalid`);
  const data = { title: optional(form, "title", 70), description: optional(form, "description", 200), ogTitle: optional(form, "ogTitle", 90), ogDescription: optional(form, "ogDescription", 200), ogImageUrl, canonicalUrl, noIndex: checkbox(form, "noIndex") };
  await prisma.seoEntry.upsert({ where: { path }, update: data, create: { path, ...data } });
  await logAudit(actor, "update", "SEO", path);
  revalidatePath(path);
  redirect(`/admin/seo?path=${encodeURIComponent(path)}&result=saved`);
}
