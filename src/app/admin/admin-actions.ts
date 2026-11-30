"use server";
import { requireAdmin as requireAdminArea } from "@/lib/admin-auth";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { $Enums } from "@/generated/prisma/client";
import { isSafeMediaReference } from "@/lib/media-validation";
import { removeReplacedMedia } from "@/lib/media-cleanup";
import { logAudit } from "@/lib/admin-auth";
import { parseSchoolDate } from "@/lib/school-time";
import { eventPhase } from "@/lib/event-schedule";
import { readPublication } from "@/lib/visibility";

async function requireAdmin() {
  await requireAdminArea("content");
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  return session;
}

function text(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(value: FormDataEntryValue | null) {
  const valueText = text(value);
  return valueText || null;
}

// Form dates are school-local (IST); never parse them in the server's time zone.
function asDate(value: FormDataEntryValue | null, endOfDay = false) {
  return parseSchoolDate(value, { endOfDay });
}

function documentFields(formData: FormData) {
  const documentUrl = optionalText(formData.get("documentUrl"));
  const documentKey = optionalText(formData.get("documentKey"));
  return { documentUrl, documentKey: documentUrl ? documentKey : null, documentName: documentUrl ? optionalText(formData.get("documentName"))?.slice(0, 160) ?? null : null };
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function noticePath(type: $Enums.NoticeType) {
  return type === $Enums.NoticeType.NEWS ? "/admin/news" : "/admin/notices";
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function createNotice(formData: FormData) {
  await requireAdmin();
  const type = text(formData.get("contentType")) === "NEWS" ? $Enums.NoticeType.NEWS : $Enums.NoticeType.NOTICE;
  const path = noticePath(type);
  const title = text(formData.get("title"));
  const category = text(formData.get("category"));
  const dateText = text(formData.get("publishDate"));
  const publishDate = asDate(formData.get("publishDate"));
  const imageUrl = optionalText(formData.get("imageUrl"));
  const imageKey = optionalText(formData.get("imageKey"));
  const imageAlt = optionalText(formData.get("imageAlt"));
  if (!title || !category) redirect(`${path}?error=required`);
  if ((dateText && !publishDate) || title.length > 200 || category.length > 120 || (imageAlt?.length ?? 0) > 240 || !isSafeMediaReference(imageUrl, imageKey)) redirect(`${path}?error=invalid`);
  const data = {
    type,
    title,
    slug: slugify(text(formData.get("slug")) || title),
    description: optionalText(formData.get("description")),
    content: optionalText(formData.get("content")),
    category,
    imageUrl,
    imageKey,
    imageAlt,
    ...documentFields(formData),
    status: readPublication(formData.get("status")),
    isPinned: formData.get("pinned") === "on",
    isArchived: formData.get("archived") === "on" || formData.get("status") === "ARCHIVED",
    publishDate,
    expiresAt: asDate(formData.get("expiresAt")),
  };
  if (data.status === "SCHEDULED" && !publishDate) redirect(`${path}/new?error=required`);
  if (data.expiresAt && publishDate && data.expiresAt <= publishDate) redirect(`${path}/new?error=invalid`);
  try {
    const created = await prisma.notice.create({ data });
    await logAudit(await requireAdminArea("content"), "create", type, created.id, title);
  } catch (error) {
    if (isUniqueConstraintError(error)) redirect(`${path}?error=duplicate-slug`);
    throw error;
  }
  for (const route of ["/", "/news", "/news/notices"]) revalidatePath(route);
  redirect(`${path}?result=created`);
}

export async function updateNotice(formData: FormData) {
  await requireAdmin();
  const id = text(formData.get("id"));
  const title = text(formData.get("title"));
  if (!id) redirect("/admin/notices?error=invalid");
  const existing = await prisma.notice.findUnique({ where: { id }, select: { type: true, slug: true, imageKey: true } });
  if (!existing) redirect("/admin/notices?error=not-found");
  const type = existing.type;
  const path = noticePath(type);
  const category = text(formData.get("category"));
  const dateText = text(formData.get("publishDate"));
  const publishDate = asDate(formData.get("publishDate"));
  const imageUrl = optionalText(formData.get("imageUrl"));
  const imageKey = optionalText(formData.get("imageKey"));
  const imageAlt = optionalText(formData.get("imageAlt"));
  if (!title || !category) redirect(`${path}/${encodeURIComponent(id)}/edit?error=required`);
  if ((dateText && !publishDate) || title.length > 200 || category.length > 120 || (imageAlt?.length ?? 0) > 240 || !isSafeMediaReference(imageUrl, imageKey)) redirect(`${path}/${encodeURIComponent(id)}/edit?error=invalid`);
  const data = {
    title,
    slug: slugify(text(formData.get("slug")) || title),
    description: optionalText(formData.get("description")),
    content: optionalText(formData.get("content")),
    category,
    imageUrl,
    imageKey,
    imageAlt,
    status: readPublication(formData.get("status")),
    publishDate,
    expiresAt: asDate(formData.get("expiresAt")),
    ...documentFields(formData),
    isPinned: formData.get("pinned") === "on",
    isArchived: formData.get("archived") === "on" || formData.get("status") === "ARCHIVED",
  };
  if (data.status === "SCHEDULED" && !publishDate) redirect(`${path}/${encodeURIComponent(id)}/edit?error=required`);
  if (data.expiresAt && publishDate && data.expiresAt <= publishDate) redirect(`${path}/${encodeURIComponent(id)}/edit?error=invalid`);
  try {
    await prisma.notice.update({ where: { id }, data });
    await logAudit(await requireAdminArea("content"), "update", type, id, title);
  } catch (error) {
    if (isUniqueConstraintError(error)) redirect(`${path}/${encodeURIComponent(id)}/edit?error=duplicate-slug`);
    throw error;
  }
  await removeReplacedMedia(existing.imageKey, imageKey);
  for (const route of ["/", "/news", "/news/notices"]) revalidatePath(route);
  if (existing.slug !== data.slug) {
    revalidatePath(type === $Enums.NoticeType.NEWS ? `/news/${existing.slug}` : `/news/notices/${existing.slug}`);
  }
  revalidatePath(type === $Enums.NoticeType.NEWS ? `/news/${data.slug}` : `/news/notices/${data.slug}`);
  redirect(`${path}?result=updated`);
}

export async function deleteNotice(formData: FormData) {
  await requireAdmin();
  const id = text(formData.get("id"));
  if (!id) return;
  const existing = await prisma.notice.findUnique({ where: { id }, select: { type: true, slug: true, imageKey: true } });
  if (!existing) return;
  await prisma.notice.delete({ where: { id } });
  await removeReplacedMedia(existing.imageKey, null);
  const path = noticePath(existing.type);
  for (const route of ["/", "/news", "/news/notices"]) revalidatePath(route);
  revalidatePath(existing.type === $Enums.NoticeType.NEWS ? `/news/${existing.slug}` : `/news/notices/${existing.slug}`);
  redirect(`${path}?result=deleted`);
}

export async function createEvent(formData: FormData) {
  await requireAdmin();
  const title = text(formData.get("title"));
  const category = text(formData.get("category"));
  const dateText = text(formData.get("eventDate"));
  const eventDate = asDate(formData.get("eventDate"));
  const endDate = asDate(formData.get("endDate"));
  if (endDate && (!eventDate || endDate < eventDate)) redirect("/admin/events?error=invalid");
  const imageUrl = optionalText(formData.get("imageUrl"));
  const imageKey = optionalText(formData.get("imageKey"));
  const imageAlt = optionalText(formData.get("imageAlt"));
  if (!title || !category) redirect("/admin/events?error=required");
  if ((dateText && !eventDate) || title.length > 200 || category.length > 120 || (imageAlt?.length ?? 0) > 240 || !isSafeMediaReference(imageUrl, imageKey)) redirect("/admin/events?error=invalid");
  try {
    const event = await prisma.event.create({ data: { title, slug: slugify(text(formData.get("slug")) || title), description: optionalText(formData.get("description")), eventDate, endDate, eventTime: optionalText(formData.get("eventTime")), endTime: optionalText(formData.get("endTime")), venue: optionalText(formData.get("venue")), category, imageUrl, imageKey, imageAlt, status: eventPhase({ eventDate, endDate, status: "UPCOMING" }) === "past" ? "PAST" : "UPCOMING", isFeatured: formData.get("featured") === "on", publication: readPublication(formData.get("publication")) } });
    await logAudit(await requireAdminArea("content"), "create", "Event", event.id, title);
    revalidatePath("/admin/events"); revalidatePath("/events"); revalidatePath("/"); revalidatePath(`/events/${event.slug}`); redirect("/admin/events?result=created");
  } catch (error) {
    if (isUniqueConstraintError(error)) redirect("/admin/events?error=duplicate-slug");
    throw error;
  }
}

export async function updateEvent(formData: FormData) {
  await requireAdmin();
  const id = text(formData.get("id"));
  const title = text(formData.get("title"));
  if (!id) redirect("/admin/events?error=invalid");
  const existing = await prisma.event.findUnique({ where: { id }, select: { slug: true, imageKey: true } });
  if (!existing) redirect("/admin/events?error=not-found");
  const category = text(formData.get("category"));
  const dateText = text(formData.get("eventDate"));
  const eventDate = asDate(formData.get("eventDate"));
  const endDate = asDate(formData.get("endDate"));
  if (endDate && (!eventDate || endDate < eventDate)) redirect("/admin/events?error=invalid");
  const imageUrl = optionalText(formData.get("imageUrl"));
  const imageKey = optionalText(formData.get("imageKey"));
  const imageAlt = optionalText(formData.get("imageAlt"));
  if (!title || !category) redirect(`/admin/events/${encodeURIComponent(id)}/edit?error=required`);
  if ((dateText && !eventDate) || title.length > 200 || category.length > 120 || (imageAlt?.length ?? 0) > 240 || !isSafeMediaReference(imageUrl, imageKey)) redirect(`/admin/events/${encodeURIComponent(id)}/edit?error=invalid`);
  const slug = slugify(text(formData.get("slug")) || title);
  try {
    await prisma.event.update({ where: { id }, data: { title, slug, description: optionalText(formData.get("description")), eventDate, endDate, eventTime: optionalText(formData.get("eventTime")), endTime: optionalText(formData.get("endTime")), venue: optionalText(formData.get("venue")), category, imageUrl, imageKey, imageAlt, status: eventPhase({ eventDate, endDate, status: "UPCOMING" }) === "past" ? "PAST" : "UPCOMING", isFeatured: formData.get("featured") === "on", publication: readPublication(formData.get("publication")) } });
  } catch (error) {
    if (isUniqueConstraintError(error)) redirect(`/admin/events/${encodeURIComponent(id)}/edit?error=duplicate-slug`);
    throw error;
  }
  await removeReplacedMedia(existing.imageKey, imageKey);
  await logAudit(await requireAdminArea("content"), "update", "Event", id, title);
  revalidatePath("/admin/events"); revalidatePath("/events"); revalidatePath("/");
  if (existing.slug !== slug) revalidatePath(`/events/${existing.slug}`);
  revalidatePath(`/events/${slug}`);
  redirect("/admin/events?result=updated");
}

export async function deleteEvent(formData: FormData) {
  await requireAdmin();
  const id = text(formData.get("id"));
  if (!id) return;
  const existing = await prisma.event.findUnique({ where: { id }, select: { slug: true, imageKey: true } });
  if (!existing) return;
  await prisma.event.delete({ where: { id } });
  await removeReplacedMedia(existing.imageKey, null);
  revalidatePath("/admin/events"); revalidatePath("/events"); revalidatePath(`/events/${existing.slug}`);
  redirect("/admin/events?result=deleted");
}
