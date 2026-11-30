"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { checkbox, linkOrNull, optional, readItems, readOrder, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { isSafeMediaReference } from "@/lib/media-validation";
import { homeSectionTypes } from "@/components/home-sections";

const back = (query: string) => redirect(`/admin/home-builder?${query}`);

function readSection(form: FormData) {
  const type = text(form, "type", 40);
  if (!(type in homeSectionTypes)) return null;
  const cta = linkOrNull(form, "ctaHref");
  const secondary = linkOrNull(form, "secondaryCtaHref");
  const items = readItems(form, "items");
  if (!cta.ok || !secondary.ok || items === null) return "invalid-link" as const;
  const imageUrl = optional(form, "imageUrl", 1000);
  const imageKey = optional(form, "imageKey", 300);
  if (!isSafeMediaReference(imageUrl, imageKey)) return "invalid" as const;
  const content: Record<string, unknown> = {};
  if (items.length) content.items = items;
  const secondaryLabel = optional(form, "secondaryCtaLabel", 80);
  if (secondaryLabel && secondary.value) { content.secondaryCtaLabel = secondaryLabel; content.secondaryCtaHref = secondary.value; }
  const note = optional(form, "note", 120);
  if (note) content.note = note;
  const body = optional(form, "body", 20000);
  if (body) content.body = body;
  if (type === "about") content.useSchoolAbout = checkbox(form, "useSchoolAbout");
  return {
    type,
    eyebrow: optional(form, "eyebrow", 120),
    title: optional(form, "title", 200),
    description: optional(form, "description", 2000),
    content: content as Prisma.InputJsonValue,
    imageUrl, imageKey, imageAlt: optional(form, "imageAlt", 240),
    ctaLabel: optional(form, "ctaLabel", 80), ctaHref: cta.value,
    enabled: checkbox(form, "enabled"),
  };
}

// "Save draft" stores edits in `draft` (visible only in Preview). "Publish" applies them live.
export async function saveHomeSection(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const intent = text(form, "intent", 20) === "publish" ? "publish" : "draft";
  const data = readSection(form);
  if (data === null) back("error=invalid");
  if (typeof data === "string") back(`error=${data}${id ? `&edit=${id}` : ""}`);
  const section = data as Exclude<typeof data, null | string>;
  if (!id) {
    const last = await prisma.homeSection.aggregate({ _max: { sortOrder: true } });
    const created = await prisma.homeSection.create({ data: { ...section, sortOrder: (last._max.sortOrder ?? 0) + 10, ...(intent === "draft" ? { enabled: false } : {}) } });
    await logAudit(actor, "create", "HomeSection", created.id, `${homeSectionTypes[section.type].label}${intent === "draft" ? " (draft, hidden)" : ""}`);
    revalidatePath("/");
    back(`result=${intent === "publish" ? "published" : "drafted"}&edit=${created.id}`);
  }
  const existing = await prisma.homeSection.findUnique({ where: { id } });
  if (!existing) back("error=not-found");
  if (intent === "publish") {
    await prisma.homeSection.update({ where: { id }, data: { ...section, draft: Prisma.DbNull } });
    await logAudit(actor, "publish", "HomeSection", id, homeSectionTypes[section.type].label);
    revalidatePath("/");
    back(`result=published&edit=${id}`);
  }
  const { type: _type, ...draft } = section;
  void _type;
  await prisma.homeSection.update({ where: { id }, data: { draft: draft as Prisma.InputJsonValue } });
  await logAudit(actor, "save-draft", "HomeSection", id, homeSectionTypes[section.type].label);
  back(`result=drafted&edit=${id}`);
}

export async function discardHomeDraft(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  await prisma.homeSection.updateMany({ where: { id }, data: { draft: Prisma.DbNull } });
  await logAudit(actor, "discard-draft", "HomeSection", id);
  back(`result=saved&edit=${id}`);
}

export async function toggleHomeSection(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const section = await prisma.homeSection.findUnique({ where: { id }, select: { enabled: true, type: true } });
  if (!section) back("error=not-found");
  await prisma.homeSection.update({ where: { id }, data: { enabled: !section!.enabled } });
  await logAudit(actor, section!.enabled ? "disable" : "enable", "HomeSection", id, homeSectionTypes[section!.type]?.label);
  revalidatePath("/");
  back("result=saved");
}

export async function reorderHomeSections(form: FormData) {
  const actor = await requireAdmin("content");
  const ids = readOrder(form);
  await prisma.$transaction(ids.map((id, index) => prisma.homeSection.updateMany({ where: { id }, data: { sortOrder: (index + 1) * 10 } })));
  await logAudit(actor, "reorder", "HomeSection", null, `${ids.length} sections`);
  revalidatePath("/");
  back("result=reordered");
}

export async function deleteHomeSection(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const section = await prisma.homeSection.findUnique({ where: { id }, select: { type: true, title: true } });
  if (!section) back("error=not-found");
  await prisma.homeSection.delete({ where: { id } });
  await logAudit(actor, "delete", "HomeSection", id, section!.title ?? section!.type);
  revalidatePath("/");
  back("result=deleted");
}
