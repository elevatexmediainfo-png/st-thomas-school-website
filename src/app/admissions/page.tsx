import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { AdmissionsPage } from "@/components/admissions-pages";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/admissions", { title: "Admissions", description: "Admissions information and enquiry form placeholders for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default async function AdmissionsRoute() {
  await connection();
  const settings = await prisma.admissionSetting.findUnique({ where: { id: "admissions" } });
  return <div id="top"><SiteHeader /><AdmissionsPage settings={settings} /><SiteFooter /></div>;
}
