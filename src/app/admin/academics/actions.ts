"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { optional, readOrder, slugify, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { readPublication } from "@/lib/visibility";

// Sections that have their own fixed page on the website; they can be unpublished but not deleted.
const builtIn = new Set(["overview", "programs", "classes", "curriculum", "subjects", "teaching-methodology", "examination-system", "co-curricular-activities"]);
const reserved = new Set(["academic-calendar", "sports", "facilities"]);

function refresh(key?: string) {
  revalidatePath("/academics", "layout");
  if (key) revalidatePath(key === "overview" ? "/academics" : `/academics/${key}`);
}

export async function saveAcademicSection(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const title = text(form, "title", 200);
  if (!title) redirect(`/admin/academics?error=required${id ? `&edit=${id}` : ""}`);
  const data = { title, summary: optional(form, "summary", 600), body: optional(form, "body", 50000), status: readPublication(form.get("status"), "DRAFT") };
  if (id) {
    const section = await prisma.academicSection.update({ where: { id }, data });
    await logAudit(actor, "update", "AcademicSection", id, title);
    refresh(section.key);
    redirect(`/admin/academics?result=saved&edit=${id}`);
  }
  const key = slugify(text(form, "key", 80) || title);
  if (!key || reserved.has(key) || (await prisma.academicSection.count({ where: { key } }))) redirect("/admin/academics?error=duplicate&new=1");
  const last = await prisma.academicSection.aggregate({ _max: { sortOrder: true } });
  const created = await prisma.academicSection.create({ data: { ...data, key, sortOrder: (last._max.sortOrder ?? 0) + 10 } });
  await logAudit(actor, "create", "AcademicSection", created.id, title);
  refresh(key);
  redirect(`/admin/academics?result=created&edit=${created.id}`);
}

export async function reorderAcademicSections(form: FormData) {
  const actor = await requireAdmin("content");
  const ids = readOrder(form);
  await prisma.$transaction(ids.map((id, index) => prisma.academicSection.updateMany({ where: { id }, data: { sortOrder: (index + 1) * 10 } })));
  await logAudit(actor, "reorder", "AcademicSection");
  refresh();
  redirect("/admin/academics?result=reordered");
}

export async function deleteAcademicSection(form: FormData) {
  const actor = await requireAdmin("content");
  const id = text(form, "id", 64);
  const section = await prisma.academicSection.findUnique({ where: { id } });
  if (!section) redirect("/admin/academics?error=not-found");
  if (builtIn.has(section.key)) redirect("/admin/academics?error=invalid");
  await prisma.academicSection.delete({ where: { id } });
  await logAudit(actor, "delete", "AcademicSection", id, section.title);
  refresh(section.key);
  redirect("/admin/academics?result=deleted");
}
