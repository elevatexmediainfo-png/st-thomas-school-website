"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit, requireAdmin } from "@/lib/admin-auth";
import { optional } from "@/lib/form";
import { prisma } from "@/lib/prisma";

const httpsOnly = (value: string | null) => { if (!value) return true; try { return new URL(value).protocol === "https:"; } catch { return false; } };

// Contact details used consistently by the header, footer, contact page, homepage and structured data.
export async function saveContactDetails(form: FormData) {
  const actor = await requireAdmin("content");
  const email = optional(form, "email", 254);
  const phone = optional(form, "phone", 40);
  const whatsappNumber = optional(form, "whatsappNumber", 20);
  const mapEmbedUrl = optional(form, "mapEmbedUrl", 2000);
  const links = { mapLink: optional(form, "mapLink", 1000), websiteUrl: optional(form, "websiteUrl", 500), facebookUrl: optional(form, "facebookUrl", 500), instagramUrl: optional(form, "instagramUrl", 500), youtubeUrl: optional(form, "youtubeUrl", 500) };
  const lat = optional(form, "mapLatitude", 20), lng = optional(form, "mapLongitude", 20);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) redirect("/admin/contact?error=invalid");
  if (phone && !/^[+0-9 ()-]{6,40}$/.test(phone)) redirect("/admin/contact?error=invalid");
  if (whatsappNumber && !/^\+?[0-9 ]{10,20}$/.test(whatsappNumber)) redirect("/admin/contact?error=invalid");
  if (Object.values(links).some((value) => !httpsOnly(value))) redirect("/admin/contact?error=invalid-link");
  // Only Google Maps embed URLs may be placed in the page's map frame.
  if (mapEmbedUrl && !/^https:\/\/(www\.)?google\.com\/maps\/embed\?/.test(mapEmbedUrl)) redirect("/admin/contact?error=invalid-link");
  const latitude = lat ? Number(lat) : null, longitude = lng ? Number(lng) : null;
  if ((latitude !== null && (!Number.isFinite(latitude) || Math.abs(latitude) > 90)) || (longitude !== null && (!Number.isFinite(longitude) || Math.abs(longitude) > 180))) redirect("/admin/contact?error=invalid");
  const data = { address: optional(form, "address", 300), phone, email, whatsappNumber, officeTimings: optional(form, "officeTimings", 300), contactDescription: optional(form, "contactDescription", 2000), mapEmbedUrl, mapLatitude: latitude, mapLongitude: longitude, ...links };
  await prisma.schoolSetting.upsert({ where: { id: "school" }, create: { id: "school", ...data }, update: data });
  await logAudit(actor, "update", "SchoolSetting", "contact");
  revalidatePath("/", "layout");
  redirect("/admin/contact?result=saved");
}
