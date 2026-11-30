import type { Metadata } from "next";
import { connection } from "next/server";
import { ContactPage } from "@/components/contact-page";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/contact", { title: "Contact", description: "Address, phone, email, office timings and map for St. Thomas English School, Ruabandha, Bhilai, Chhattisgarh." });
}

export default async function ContactRoute() {
  await connection();
  const admissions = await prisma.admissionSetting.findUnique({ where: { id: "admissions" }, select: { isPublished: true, availableClasses: true } });
  const classes = admissions?.isPublished && Array.isArray(admissions.availableClasses) ? admissions.availableClasses.filter((c): c is string => typeof c === "string") : [];
  return <div id="top"><SiteHeader /><ContactPage classes={classes} /><SiteFooter /></div>;
}
