import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { seoManagedPaths, siteBaseUrl } from "@/lib/seo";
import { liveNoticeWhere, livePageWhere } from "@/lib/visibility";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const now = new Date();
  const [settings, entries, news, notices, events, albums, pages, academic] = await Promise.all([
    prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { canonicalBaseUrl: true, allowIndexing: true } }),
    prisma.seoEntry.findMany({ where: { noIndex: true }, select: { path: true } }),
    prisma.notice.findMany({ where: liveNoticeWhere("NEWS", now), select: { slug: true, updatedAt: true } }),
    prisma.notice.findMany({ where: liveNoticeWhere("NOTICE", now), select: { slug: true, updatedAt: true } }),
    prisma.event.findMany({ where: { publication: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    prisma.galleryAlbum.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    prisma.page.findMany({ where: { AND: [livePageWhere(now), { noIndex: false }] }, select: { slug: true, updatedAt: true } }),
    prisma.academicSection.findMany({ where: { status: "PUBLISHED" }, select: { key: true, updatedAt: true } }),
  ]);
  if (settings && !settings.allowIndexing) return [];
  const base = siteBaseUrl(settings?.canonicalBaseUrl);
  const hidden = new Set(entries.map((entry) => entry.path));
  const fixed = [...seoManagedPaths.map((item) => item.path), "/academics/sports", "/academics/facilities", "/academics/academic-calendar", "/administration/management", "/administration/principal", "/administration/chairman-director"];
  const academicPaths = academic.filter((a) => a.key !== "overview").map((a) => ({ url: `${base}/academics/${a.key}`, lastModified: a.updatedAt }));
  return [
    ...fixed.filter((path) => !hidden.has(path)).map((path) => ({ url: `${base}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...academicPaths,
    ...news.map((n) => ({ url: `${base}/news/${n.slug}`, lastModified: n.updatedAt })),
    ...notices.map((n) => ({ url: `${base}/news/notices/${n.slug}`, lastModified: n.updatedAt })),
    ...events.map((e) => ({ url: `${base}/events/${e.slug}`, lastModified: e.updatedAt })),
    ...albums.map((a) => ({ url: `${base}/gallery/${a.slug}`, lastModified: a.updatedAt })),
    ...pages.map((p) => ({ url: `${base}/pages/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
