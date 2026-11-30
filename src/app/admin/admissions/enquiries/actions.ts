"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EnquiryStatus } from "@/generated/prisma/client";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { enquiryStatusLabels } from "@/lib/enquiries";
import { text } from "@/lib/form";
import { prisma } from "@/lib/prisma";

const back = (id: string, query: string): never => redirect(`/admin/admissions/enquiries?view=${id}&${query}#enquiry`);

export async function updateEnquiryStatusAction(form: FormData) {
  const actor = await requireAdmin("enquiries");
  const id = text(form, "id", 64);
  const status = text(form, "status", 20);
  if (!id || !(status in enquiryStatusLabels)) back(id, "error=invalid");
  const enquiry = await prisma.enquiry.findUnique({ where: { id }, select: { status: true } });
  if (!enquiry) redirect("/admin/admissions/enquiries?error=not-found");
  if (enquiry.status !== status) {
    await prisma.$transaction([
      prisma.enquiry.update({ where: { id }, data: { status: status as EnquiryStatus } }),
      prisma.enquiryNote.create({ data: { enquiryId: id, authorName: actor.name, body: `Status changed from ${enquiryStatusLabels[enquiry.status]} to ${enquiryStatusLabels[status]}.` } }),
    ]);
    await logAudit(actor, `status:${status}`, "Enquiry", id);
  }
  revalidatePath("/admin/admissions/enquiries");
  back(id, "result=saved");
}

export async function addEnquiryNote(form: FormData) {
  const actor = await requireAdmin("enquiries");
  const id = text(form, "id", 64);
  const body = text(form, "note", 2000);
  if (!body) back(id, "error=required");
  await prisma.enquiryNote.create({ data: { enquiryId: id, authorName: actor.name, body } });
  await logAudit(actor, "note", "Enquiry", id);
  back(id, "result=saved");
}

export async function deleteEnquiryAction(form: FormData) {
  const actor = await requireAdmin("enquiries");
  const id = text(form, "id", 64);
  const enquiry = await prisma.enquiry.findUnique({ where: { id }, select: { applicantName: true } });
  if (!enquiry) redirect("/admin/admissions/enquiries?error=not-found");
  await prisma.enquiry.delete({ where: { id } });
  await logAudit(actor, "delete", "Enquiry", id, `Enquiry from ${enquiry.applicantName}`);
  revalidatePath("/admin/admissions/enquiries");
  redirect("/admin/admissions/enquiries?result=deleted");
}
