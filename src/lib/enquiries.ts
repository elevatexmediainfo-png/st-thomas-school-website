import type { Prisma } from "@/generated/prisma/client";
import { parseSchoolDate } from "@/lib/school-time";

export const enquiryStatuses = [["NEW", "New"], ["CONTACTED", "Contacted"], ["IN_PROGRESS", "In progress"], ["CONVERTED", "Converted (admitted)"], ["CLOSED", "Closed"]] as const;
export const enquiryStatusLabels: Record<string, string> = Object.fromEntries(enquiryStatuses);
export type EnquiryFilters = { q?: string; status?: string; className?: string; from?: string; to?: string };

export function enquiryWhere(filters: EnquiryFilters): Prisma.EnquiryWhereInput {
  const q = filters.q?.trim().slice(0, 100);
  const from = parseSchoolDate(filters.from ?? null);
  const to = parseSchoolDate(filters.to ?? null, { endOfDay: true });
  const status = enquiryStatuses.some(([value]) => value === filters.status) ? filters.status as Prisma.EnquiryWhereInput["status"] : undefined;
  return {
    ...(q ? { OR: [{ applicantName: { contains: q, mode: "insensitive" } }, { studentName: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/[\s()-]/g, "") } }, { email: { contains: q, mode: "insensitive" } }, { message: { contains: q, mode: "insensitive" } }] } : {}),
    ...(status ? { status } : {}),
    ...(filters.className ? { classApplyingFor: filters.className === "__none" ? null : filters.className } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
  };
}

// Neutralise spreadsheet formulas (CSV injection) and quote every cell.
export function csvCell(value: unknown) {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
