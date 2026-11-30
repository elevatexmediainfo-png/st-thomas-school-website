"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { checkbox, httpsUrlOrNull, optional, slugify, text } from "@/lib/form";
import { isSafeMediaReference } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import { parseSchoolDate } from "@/lib/school-time";
import { readPublication } from "@/lib/visibility";

const reserved = new Set(["admin", "api", "files", "news", "events", "gallery", "about", "academics", "administration", "admissions", "contact", "downloads", "leadership", "achievements"]);

function readPage(form: FormData) {
  const title = text(form, "title", 200);
  const slug = slugify(text(form, "slug", 120) || title);
  const heroImageUrl = optional(form, "heroImageUrl", 1000);
  const heroImageKey = optional(form, "heroImageKey", 300);
  const ogRaw = optional(form, "ogImageUrl", 1000);
  const canonicalRaw = optional(form, "canonicalUrl", 1000);
  if (!title || !slug) return { error: "required" as const };
  if (reserved.has(slug)) return { error: "duplicate" as const };
  if (!isSafeMediaReference(heroImageUrl, heroImageKey) || (ogRaw && !httpsUrlOrNull(ogRaw)) || (canonicalRaw && !httpsUrlOrNull(canonicalRaw))) return { error: "invalid" as const };
  return {
    data: {
      title, slug,
      description: optional(form, "description", 500),
      body: optional(form, "body", 100000),
      heroImageUrl, heroImageKey, heroImageAlt: optional(form, "heroImageAlt", 240),
      seoTitle: optional(form, "seoTitle", 70),
      seoDescription: optional(form, "seoDescription", 200),
      ogImageUrl: ogRaw, canonicalUrl: canonicalRaw,
      noIndex: checkbox(form, "noIndex"),
    },
  };
}

export async function savePage(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const intent = text(form, "intent", 20) === "publish" ? "publish" : "draft";
  const parsed = readPage(form);
  const back = (query: string): never => redirect(id ? `/admin/pages/${id}?${query}` : `/admin/pages/new?${query}`);
  if ("error" in parsed) back(`error=${parsed.error}`);
  const data = parsed.data!;
  const requested = readPublication(form.get("status"), "PUBLISHED");
  const publishAt = parseSchoolDate(form.get("publishAt"));
  if (requested === "SCHEDULED" && !publishAt) back("error=required");
  const clash = await prisma.page.findFirst({ where: { slug: data.slug, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
  if (clash) back("error=duplicate");

  if (!id) {
    const created = await prisma.page.create({ data: { ...data, status: intent === "publish" ? requested : "DRAFT", publishAt: requested === "SCHEDULED" ? publishAt : null } });
    await logAudit(actor, intent === "publish" ? "publish" : "create", "Page", created.id, data.title);
    revalidatePath("/pages/[slug]", "page");
    redirect(`/admin/pages/${created.id}?result=${intent === "publish" ? "published" : "drafted"}`);
  }
  const existing = await prisma.page.findUnique({ where: { id }, select: { status: true } });
  if (!existing) redirect("/admin/pages?error=not-found");
  const isLive = existing.status === "PUBLISHED" || existing.status === "SCHEDULED";
  if (intent === "draft" && isLive) {
    // Keep the live page unchanged; store edits as a draft revision for preview.
    await prisma.page.update({ where: { id }, data: { draft: data as unknown as Prisma.InputJsonValue } });
    await logAudit(actor, "save-draft", "Page", id, data.title);
    back("result=drafted");
  }
  await prisma.page.update({ where: { id }, data: { ...data, draft: Prisma.DbNull, status: intent === "publish" ? requested : (existing.status === "PUBLISHED" ? "PUBLISHED" : requested === "PUBLISHED" ? "DRAFT" : requested), publishAt: requested === "SCHEDULED" ? publishAt : null } });
  await logAudit(actor, intent === "publish" ? "publish" : "update", "Page", id, data.title);
  revalidatePath(`/pages/${data.slug}`);
  back(`result=${intent === "publish" ? "published" : "saved"}`);
}

export async function setPageStatus(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const status = readPublication(form.get("status"), "UNPUBLISHED");
  const page = await prisma.page.update({ where: { id }, data: { status, ...(status !== "SCHEDULED" ? { publishAt: null } : {}) } });
  await logAudit(actor, `status:${status}`, "Page", id, page.title);
  revalidatePath(`/pages/${page.slug}`);
  redirect("/admin/pages?result=saved");
}

export async function deletePage(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) redirect("/admin/pages?error=not-found");
  await prisma.page.delete({ where: { id } });
  await prisma.navigationItem.updateMany({ where: { href: `/pages/${page.slug}` }, data: { enabled: false } });
  await logAudit(actor, "delete", "Page", id, page.title);
  revalidatePath(`/pages/${page.slug}`);
  redirect("/admin/pages?result=deleted");
}
