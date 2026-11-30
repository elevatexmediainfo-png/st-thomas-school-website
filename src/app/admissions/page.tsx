import type { Metadata } from "next";
import { connection } from "next/server";
import { AdmissionsPage } from "@/components/admissions-pages";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { liveDownloadWhere } from "@/lib/visibility";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/admissions", { title: "Admissions", description: "Admission process, classes, documents and enquiry form for St. Thomas English School, Ruabandha, Bhilai." });
}

export default async function AdmissionsRoute() {
  await connection();
  const [settings, faqs, forms] = await Promise.all([
    prisma.admissionSetting.findUnique({ where: { id: "admissions" } }),
    prisma.admissionFaq.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    // Published downloads in an admission category appear as forms on the Admissions page.
    prisma.download.findMany({ where: { AND: [liveDownloadWhere(), { category: { contains: "admission", mode: "insensitive" } }] }, orderBy: [{ publishDate: "desc" }, { createdAt: "desc" }], take: 6 }),
  ]);
  return <div id="top"><SiteHeader /><AdmissionsPage settings={settings} faqs={faqs} forms={forms} /><SiteFooter /></div>;
}
