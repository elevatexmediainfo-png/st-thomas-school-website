import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { siteBaseUrl } from "@/lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const settings = await prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { canonicalBaseUrl: true, allowIndexing: true } });
  const base = siteBaseUrl(settings?.canonicalBaseUrl);
  if (settings && !settings.allowIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, sitemap: `${base}/sitemap.xml`, host: base };
}
