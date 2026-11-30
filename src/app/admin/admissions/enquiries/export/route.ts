import { NextResponse } from "next/server";
import { canAccess, getAdminActor, logAudit } from "@/lib/admin-auth";
import { csvCell, enquiryStatusLabels, enquiryWhere } from "@/lib/enquiries";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";

// CSV export of enquiries matching the current filters. Admin-only; never cached.
export async function GET(request: Request) {
  const actor = await getAdminActor();
  if (!actor || !canAccess(actor.role, "enquiries")) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const enquiries = await prisma.enquiry.findMany({ where: enquiryWhere(params), orderBy: { createdAt: "desc" }, include: { notes: { orderBy: { createdAt: "asc" } } }, take: 5000 });
  const header = ["Received (IST)", "Parent / guardian", "Student", "Phone", "Email", "Class", "Status", "Message", "Notes"];
  const rows = enquiries.map((e) => [formatSchoolDateTime(e.createdAt), e.applicantName, e.studentName, e.phone, e.email, e.classApplyingFor, enquiryStatusLabels[e.status] ?? e.status, e.message, e.notes.map((n) => `${n.authorName ?? ""}: ${n.body}`).join(" | ")]);
  const csv = "﻿" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  await logAudit(actor, "export", "Enquiry", null, `${enquiries.length} rows`);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="admission-enquiries-${date}.csv"`, "Cache-Control": "no-store" } });
}
