"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { contentModels, type ModelDef } from "@/lib/content-models";
import { optional, text } from "@/lib/form";
import { removeReplacedMedia } from "@/lib/media-cleanup";
import { isSafeMediaReference } from "@/lib/media-validation";
import { prisma } from "@/lib/prisma";
import { parseSchoolDate } from "@/lib/school-time";
import { readPublication } from "@/lib/visibility";

type Delegate = {
  create(args: { data: Record<string, unknown> }): Promise<{ id: string }>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<{ id: string }>;
  delete(args: { where: { id: string } }): Promise<Record<string, unknown>>;
  findUnique(args: { where: { id: string } }): Promise<Record<string, unknown> | null>;
};

const delegates: Record<string, () => Delegate> = {
  calendar: () => prisma.schoolCalendarItem as unknown as Delegate,
  "academic-calendar": () => prisma.academicCalendarEntry as unknown as Delegate,
  subjects: () => prisma.subject as unknown as Delegate,
  "co-curricular": () => prisma.coCurricularActivity as unknown as Delegate,
  sports: () => prisma.sport as unknown as Delegate,
};

function readImages(form: FormData, key: string) {
  try {
    const parsed: unknown = JSON.parse(text(form, key, 50000) || "[]");
    if (!Array.isArray(parsed)) return null;
    const images = parsed.slice(0, 30).map((raw) => {
      const item = raw as Record<string, unknown>;
      const url = typeof item.url === "string" ? item.url : "";
      const k = typeof item.key === "string" && item.key ? item.key : null;
      return isSafeMediaReference(url, k) && url ? { url, ...(k ? { key: k } : {}), alt: typeof item.alt === "string" ? item.alt.slice(0, 240) : "" } : null;
    });
    return images.includes(null) ? null : images;
  } catch {
    return null;
  }
}

function buildData(def: ModelDef, form: FormData): Record<string, unknown> | string {
  const data: Record<string, unknown> = {};
  for (const field of def.fields) {
    const max = field.max ?? 5000;
    switch (field.type) {
      case "text": case "textarea": case "richtext": {
        const value = field.required ? text(form, field.name, max) : optional(form, field.name, max);
        if (field.required && !value) return "required";
        data[field.name] = value;
        break;
      }
      case "select": {
        const value = text(form, field.name, 60);
        data[field.name] = field.options?.some(([v]) => v === value) ? value : field.options?.[0]?.[0];
        break;
      }
      case "date": {
        const value = parseSchoolDate(form.get(field.name));
        if (field.required && !value) return "required";
        data[field.name] = value;
        break;
      }
      case "number": data[field.name] = Number.parseInt(text(form, field.name, 10), 10) || 0; break;
      case "checkbox": data[field.name] = form.get(field.name) === "on"; break;
      case "image": {
        const url = optional(form, "imageUrl", 1000);
        const key = optional(form, "imageKey", 300);
        if (!isSafeMediaReference(url, key)) return "invalid";
        Object.assign(data, { imageUrl: url, imageKey: key, imageAlt: optional(form, "imageAlt", 240) });
        break;
      }
      case "images": {
        const images = readImages(form, field.name);
        if (!images) return "invalid";
        data[field.name] = images;
        break;
      }
    }
  }
  if (data.startDate instanceof Date && data.endDate instanceof Date && data.endDate < data.startDate) return "invalid";
  if (def.hasStatus) data.status = readPublication(form.get("status"), "DRAFT");
  return data;
}

export async function saveContent(form: FormData) {
  const actor = await requireAdmin("content");
  const model = text(form, "model", 40);
  const def = contentModels[model];
  if (!def) redirect("/admin?error=invalid");
  const id = optional(form, "id", 64);
  const back = (query: string): never => redirect(`/admin/${model}?${query}${id ? `&edit=${id}` : ""}`);
  const data = buildData(def, form);
  if (typeof data === "string") back(`error=${data}`);
  const delegate = delegates[model]();
  const record = data as Record<string, unknown>;
  if (id) {
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing) redirect(`/admin/${model}?error=not-found`);
    await delegate.update({ where: { id }, data: record });
    if ("imageKey" in record) await removeReplacedMedia((existing.imageKey as string | null) ?? null, (record.imageKey as string | null) ?? null);
    await logAudit(actor, "update", model, id, String(record[def.titleField] ?? ""));
  } else {
    const created = await delegate.create({ data: record });
    await logAudit(actor, "create", model, created.id, String(record[def.titleField] ?? ""));
  }
  revalidatePath(`/admin/${model}`);
  if (def.publicPath) revalidatePath(def.publicPath);
  redirect(`/admin/${model}?result=${id ? "saved" : "created"}`);
}

export async function deleteContent(form: FormData) {
  const actor = await requireAdmin("content");
  const model = text(form, "model", 40);
  const def = contentModels[model];
  const id = text(form, "id", 64);
  if (!def || !id) redirect("/admin?error=invalid");
  const delegate = delegates[model]();
  const existing = await delegate.findUnique({ where: { id } });
  if (!existing) redirect(`/admin/${model}?error=not-found`);
  await delegate.delete({ where: { id } });
  if (existing.imageKey) await removeReplacedMedia(existing.imageKey as string, null);
  await logAudit(actor, "delete", model, id, String(existing[def.titleField] ?? ""));
  revalidatePath(`/admin/${model}`);
  if (def.publicPath) revalidatePath(def.publicPath);
  redirect(`/admin/${model}?result=deleted`);
}
