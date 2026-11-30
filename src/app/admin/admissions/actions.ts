"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { httpsUrlOrNull, optional, readOrder, text } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { parseSchoolDate } from "@/lib/school-time";
import { readPublication } from "@/lib/visibility";

const lines = (value: string) => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 60);

function refresh() {
  revalidatePath("/admissions");
  revalidatePath("/");
  revalidatePath("/admin/admissions");
}

export async function saveAdmissions(form: FormData) {
  const actor = await requireAdmin("admissions");
  const startDate = parseSchoolDate(form.get("startDate"));
  const endDate = parseSchoolDate(form.get("endDate"), { endOfDay: true });
  if (endDate && startDate && endDate < startDate) redirect("/admin/admissions?error=invalid");
  const formUrl = optional(form, "formUrl", 1000);
  if (formUrl && !httpsUrlOrNull(formUrl)) redirect("/admin/admissions?error=invalid-link");
  // "Date | What happens" per line, e.g. "15 Jan 2027 | Registration opens".
  const importantDates = lines(text(form, "importantDates", 5000)).map((line) => { const [date, ...rest] = line.split("|"); return { date: date.trim(), label: rest.join("|").trim() }; });
  const data = {
    headline: optional(form, "headline", 200),
    introduction: optional(form, "introduction", 3000),
    startDate, endDate,
    availableClasses: lines(text(form, "availableClasses", 3000)),
    eligibility: optional(form, "eligibility", 3000),
    ageCriteria: optional(form, "ageCriteria", 3000),
    requiredDocuments: lines(text(form, "requiredDocuments", 5000)),
    admissionProcess: lines(text(form, "admissionProcess", 5000)),
    importantInstructions: lines(text(form, "importantInstructions", 5000)),
    importantDates,
    guidelines: optional(form, "guidelines", 10000),
    applicationInstructions: optional(form, "applicationInstructions", 10000),
    feeInformation: optional(form, "feeInformation", 10000),
    contactInformation: optional(form, "contactInformation", 1000),
    formTitle: optional(form, "formTitle", 200),
    formDescription: optional(form, "formDescription", 1000),
    formUrl,
    isPublished: form.get("published") === "on",
  };
  await prisma.admissionSetting.upsert({ where: { id: "admissions" }, create: { id: "admissions", ...data }, update: data });
  await logAudit(actor, "update", "AdmissionSetting", "admissions", data.isPublished ? "published" : "not published");
  refresh();
  redirect("/admin/admissions?result=saved");
}

export async function saveFaq(form: FormData) {
  const actor = await requireAdmin("admissions");
  const id = text(form, "id", 64);
  const question = text(form, "question", 300);
  const answer = text(form, "answer", 5000);
  if (!question || !answer) redirect(`/admin/admissions?error=required${id ? `&faq=${id}` : "&faq=new"}#faqs`);
  const status = readPublication(form.get("status"), "PUBLISHED");
  if (id) {
    await prisma.admissionFaq.update({ where: { id }, data: { question, answer, status } });
    await logAudit(actor, "update", "AdmissionFaq", id, question);
  } else {
    const last = await prisma.admissionFaq.aggregate({ _max: { sortOrder: true } });
    const created = await prisma.admissionFaq.create({ data: { question, answer, status, sortOrder: (last._max.sortOrder ?? 0) + 10 } });
    await logAudit(actor, "create", "AdmissionFaq", created.id, question);
  }
  refresh();
  redirect("/admin/admissions?result=saved#faqs");
}

export async function reorderFaqs(form: FormData) {
  const actor = await requireAdmin("admissions");
  const ids = readOrder(form);
  await prisma.$transaction(ids.map((id, index) => prisma.admissionFaq.updateMany({ where: { id }, data: { sortOrder: (index + 1) * 10 } })));
  await logAudit(actor, "reorder", "AdmissionFaq");
  refresh();
  redirect("/admin/admissions?result=reordered#faqs");
}

export async function deleteFaq(form: FormData) {
  const actor = await requireAdmin("admissions");
  const id = text(form, "id", 64);
  const faq = await prisma.admissionFaq.findUnique({ where: { id } });
  if (!faq) redirect("/admin/admissions?error=not-found#faqs");
  await prisma.admissionFaq.delete({ where: { id } });
  await logAudit(actor, "delete", "AdmissionFaq", id, faq.question);
  refresh();
  redirect("/admin/admissions?result=deleted#faqs");
}
