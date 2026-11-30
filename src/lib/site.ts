import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

// Neutral fallbacks only: these are the school's name and logo already published on the site,
// used if the settings row is missing. No other school facts are hardcoded.
const FALLBACK_NAME = "St. Thomas English School, Ruabandha, Bhilai.";
const FALLBACK_LOGO = "/school-logo.png";

export type NavLink = { id: string; label: string; href: string; openInNewTab: boolean; isHighlighted: boolean };

export type SocialLink = { label: string; short: string; href: string };

export const getSiteSettings = cache(async () => {
  await connection();
  const [settings, navigation] = await Promise.all([
    prisma.schoolSetting.findUnique({ where: { id: "school" } }),
    prisma.navigationItem.findMany({ where: { enabled: true }, orderBy: [{ sortOrder: "asc" }, { label: "asc" }] }),
  ]);
  const byLocation = (location: string): NavLink[] => navigation.filter((item) => item.location === location).map(({ id, label, href, openInNewTab, isHighlighted }) => ({ id, label, href, openInNewTab, isHighlighted }));
  const social: SocialLink[] = [
    settings?.facebookUrl && { label: "Facebook", short: "f", href: settings.facebookUrl },
    settings?.instagramUrl && { label: "Instagram", short: "ig", href: settings.instagramUrl },
    settings?.youtubeUrl && { label: "YouTube", short: "yt", href: settings.youtubeUrl },
    settings?.whatsappNumber && { label: "WhatsApp", short: "wa", href: `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, "")}` },
  ].filter((item): item is SocialLink => Boolean(item));
  return {
    settings,
    schoolName: settings?.schoolName?.trim() || FALLBACK_NAME,
    tagline: settings?.tagline?.trim() || "",
    location: settings?.address?.trim() || "",
    logoUrl: settings?.logoUrl?.trim() || FALLBACK_LOGO,
    phone: settings?.phone?.trim() || "",
    email: settings?.email?.trim() || "",
    officeTimings: settings?.officeTimings?.trim() || "",
    footerText: settings?.footerText?.trim() || "",
    copyrightText: settings?.copyrightText?.trim() || "",
    affiliationText: settings?.affiliationText?.trim() || "",
    announcement: settings?.announcementEnabled && settings.announcementText?.trim() ? { text: settings.announcementText.trim(), link: settings.announcementLink?.trim() || "" } : null,
    social,
    nav: {
      header: byLocation("HEADER"),
      topbar: byLocation("TOPBAR"),
      footerExplore: byLocation("FOOTER_EXPLORE"),
      footerHelpful: byLocation("FOOTER_HELPFUL"),
      footerContact: byLocation("FOOTER_CONTACT"),
    },
  };
});

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

export function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href);
}
