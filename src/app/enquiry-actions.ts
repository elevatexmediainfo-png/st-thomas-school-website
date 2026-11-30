"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

const clean = (form: FormData, key: string, max: number) => {
  const value = form.get(key);
  return typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max + 1) : "";
};

// Public admission enquiry. Validates every field, blocks bots (honeypot + timing),
// and rate-limits by a salted hash of the client address (no raw IP is stored).
export async function submitEnquiry(form: FormData): Promise<{ success?: true; error?: string }> {
  if (clean(form, "website", 200)) return { success: true };
  const startedAt = Number(clean(form, "startedAt", 20));
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) return { success: true };

  const applicantName = clean(form, "guardianName", 160);
  const studentName = clean(form, "studentName", 160);
  const rawPhone = clean(form, "phone", 30);
  const phone = rawPhone.replace(/[\s().-]/g, "");
  const email = clean(form, "email", 254).toLowerCase();
  const classApplyingFor = clean(form, "classGrade", 100) || null;
  const message = clean(form, "message", 5000);

  const errors: string[] = [];
  if (!applicantName || applicantName.length > 160) errors.push("parent / guardian name");
  if (!studentName || studentName.length > 160) errors.push("student name");
  if (!/^\+?\d{10,15}$/.test(phone)) errors.push("phone number (10–15 digits)");
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) errors.push("email address");
  if (!message || message.length > 5000) errors.push("message");
  if ((message.match(/https?:\/\//g) ?? []).length > 2) errors.push("message (too many links)");
  const settings = await prisma.admissionSetting.findUnique({ where: { id: "admissions" }, select: { isPublished: true, availableClasses: true } });
  const classes = settings?.isPublished && Array.isArray(settings.availableClasses) ? settings.availableClasses.filter((c): c is string => typeof c === "string") : [];
  if (classApplyingFor && classes.length && !classes.includes(classApplyingFor)) errors.push("class");
  if (errors.length) return { error: `Please check the ${errors.join(", ")}.` };

  const requestHeaders = await headers();
  const address = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
  const sourceHash = createHash("sha256").update(`${process.env.AUTH_SECRET ?? "enquiry"}:${address}`).digest("hex").slice(0, 32);
  const now = Date.now();
  const [recent, today, duplicate] = await Promise.all([
    prisma.enquiry.count({ where: { sourceHash, createdAt: { gte: new Date(now - 10 * 60 * 1000) } } }),
    prisma.enquiry.count({ where: { sourceHash, createdAt: { gte: new Date(now - 24 * 60 * 60 * 1000) } } }),
    prisma.enquiry.count({ where: { phone, message, createdAt: { gte: new Date(now - 60 * 60 * 1000) } } }),
  ]);
  if (duplicate) return { success: true };
  if (recent >= 3 || today >= 10) return { error: "Too many enquiries were sent from this connection. Please try again later or call the school office." };

  await prisma.enquiry.create({ data: { applicantName, studentName, phone, email: email || null, classApplyingFor, enquiryType: "ADMISSION", message, sourceHash } });
  return { success: true };
}

export type EnquiryFormState = { success?: boolean; error?: string; submittedAt?: number };

// useActionState-compatible wrapper: works as a plain POST form even before JavaScript loads.
export async function submitEnquiryForm(_previous: EnquiryFormState, form: FormData): Promise<EnquiryFormState> {
  const result = await submitEnquiry(form);
  return result.error ? { error: result.error } : { success: true, submittedAt: Date.now() };
}
