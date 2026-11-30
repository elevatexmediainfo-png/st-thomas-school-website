import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { ContactPage } from "@/components/contact-page";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/contact", { title: "Contact", description: "Contact St. Thomas English School, Ruabandha, Bhilai. in Ruabandha, Bhilai, Chhattisgarh." });
}

export default async function ContactRoute() {
  await connection();
  const settings = await prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { schoolName: true, address: true, phone: true, email: true, mapLink: true, websiteUrl: true, instagramUrl: true, facebookUrl: true, youtubeUrl: true } });
  return <div id="top"><SiteHeader /><ContactPage settings={settings} /><SiteFooter /></div>;
}
