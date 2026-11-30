import type { Metadata } from "next";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site";

// Public routes whose SEO can be edited in Admin -> SEO. Detail pages (news, events, albums, CMS pages)
// derive SEO from their own records.
export const seoManagedPaths: { path: string; label: string }[] = [
  { path: "/", label: "Homepage" },
  { path: "/about", label: "About" },
  { path: "/about/vision-mission", label: "Vision & Mission" },
  { path: "/about/principal-message", label: "Principal's message" },
  { path: "/about/chairman-message", label: "Chairman's message" },
  { path: "/academics", label: "Academics overview" },
  { path: "/administration", label: "Administration" },
  { path: "/administration/faculty-staff", label: "Faculty & Staff" },
  { path: "/leadership", label: "Leadership & Management" },
  { path: "/admissions", label: "Admissions" },
  { path: "/news", label: "News" },
  { path: "/news/notices", label: "Notices" },
  { path: "/events", label: "Events" },
  { path: "/gallery", label: "Gallery" },
  { path: "/achievements", label: "Achievements" },
  { path: "/downloads", label: "Downloads" },
  { path: "/contact", label: "Contact" },
];

export function siteBaseUrl(configured?: string | null) {
  const value = configured?.trim() || process.env.SITE_URL || "https://stthomasschoolbhilai.com";
  try { return new URL(value).origin; } catch { return "https://stthomasschoolbhilai.com"; }
}

const getSeoEntry = cache(async (path: string) => prisma.seoEntry.findUnique({ where: { path } }));

type Overrides = { title?: string | null; description?: string | null; image?: string | null; noIndex?: boolean; canonical?: string | null; type?: "website" | "article" };

export async function buildMetadata(path: string, overrides: Overrides = {}): Promise<Metadata> {
  const [site, entry] = await Promise.all([getSiteSettings(), getSeoEntry(path)]);
  const s = site.settings;
  const base = siteBaseUrl(s?.canonicalBaseUrl);
  const pageTitle = entry?.title || overrides.title || null;
  const title = path === "/" ? (entry?.title || s?.seoTitle || site.schoolName) : pageTitle ? `${pageTitle} | ${site.schoolName}` : site.schoolName;
  const description = entry?.description || overrides.description || s?.seoDescription || site.schoolName;
  const image = entry?.ogImageUrl || overrides.image || s?.ogImageUrl || null;
  const noIndex = !(s?.allowIndexing ?? true) || entry?.noIndex || overrides.noIndex;
  const canonical = entry?.canonicalUrl || overrides.canonical || `${base}${path === "/" ? "" : path}`;
  return {
    metadataBase: new URL(base),
    title: { absolute: title },
    description,
    keywords: s?.seoKeywords ? s.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    alternates: { canonical },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title: entry?.ogTitle || title, description: entry?.ogDescription || description, siteName: site.schoolName, locale: "en_IN", type: overrides.type ?? "website", url: canonical, ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title: entry?.ogTitle || title, description: entry?.ogDescription || description, ...(image ? { images: [image] } : {}) },
  };
}

// schema.org structured data for the school, built only from stored settings (no invented facts).
export async function schoolJsonLd() {
  const site = await getSiteSettings();
  const s = site.settings;
  const base = siteBaseUrl(s?.canonicalBaseUrl);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "School",
    name: site.schoolName,
    url: base,
    logo: site.logoUrl.startsWith("http") ? site.logoUrl : `${base}${site.logoUrl}`,
  };
  if (site.location) data.address = { "@type": "PostalAddress", streetAddress: site.location, addressCountry: "IN" };
  if (site.phone) data.telephone = site.phone;
  if (site.email) data.email = site.email;
  if (s?.mapLatitude && s?.mapLongitude) data.geo = { "@type": "GeoCoordinates", latitude: Number(s.mapLatitude), longitude: Number(s.mapLongitude) };
  if (s?.establishmentYear) data.foundingDate = s.establishmentYear;
  const sameAs = site.social.filter((item) => item.label !== "WhatsApp").map((item) => item.href);
  if (sameAs.length) data.sameAs = sameAs;
  return data;
}
