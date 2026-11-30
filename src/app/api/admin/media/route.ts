import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { guardAdminRequest } from "@/lib/admin-api";
import { getAdminActor, logAudit } from "@/lib/admin-auth";
import { getMediaStorage, safeMediaKey } from "@/lib/media-storage";
import { findMediaReferences } from "@/lib/media-cleanup";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const maxImageBytes = 8 * 1024 * 1024;
const maxDocumentBytes = 15 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function matchesType(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (contentType === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (contentType === "image/avif") return String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif");
  if (contentType === "application/pdf") return String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  return false;
}

function cleanFileName(name: string) {
  return name.replace(/[^\w .()-]+/g, "").replace(/\s+/g, " ").trim().slice(0, 160) || "file";
}

export async function POST(request: Request) {
  const denied = await guardAdminRequest(request);
  if (denied) return denied;
  const storage = getMediaStorage();
  if (!storage) return NextResponse.json({ error: "Media storage is not configured. No file was stored." }, { status: 503 });

  const form = await request.formData();
  const file = form.get("file");
  const altText = String(form.get("altText") ?? "").trim();
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  const isDocument = file.type === "application/pdf";
  if (!isDocument && !imageTypes.has(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, WebP or AVIF image, or a PDF document." }, { status: 415 });
  const limit = isDocument ? maxDocumentBytes : maxImageBytes;
  if (file.size < 1 || file.size > limit) return NextResponse.json({ error: isDocument ? "PDF documents must be smaller than 15 MB." : "Images must be smaller than 8 MB." }, { status: 413 });
  if (altText.length > 240) return NextResponse.json({ error: "Alt text must be 240 characters or fewer." }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesType(bytes, file.type)) return NextResponse.json({ error: "The file contents do not match its type." }, { status: 415 });

  const key = isDocument ? `school/docs/${randomUUID()}.pdf` : `school/${randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
  let uploaded: Awaited<ReturnType<typeof storage.upload>>;
  try {
    uploaded = await storage.upload({ key, bytes, contentType: file.type, altText });
  } catch (error) {
    const details = (typeof error === "object" && error !== null ? error : {}) as { http_code?: unknown; message?: unknown };
    console.error("Media upload failed", { httpCode: typeof details.http_code === "number" ? details.http_code : undefined, message: typeof details.message === "string" ? details.message.slice(0, 300) : undefined });
    return NextResponse.json({ error: "The media provider could not store this file." }, { status: 502 });
  }
  const actor = await getAdminActor();
  const fileName = cleanFileName(file.name);
  let asset = await prisma.mediaAsset.create({ data: { kind: isDocument ? "DOCUMENT" : "IMAGE", url: uploaded.url, key: uploaded.key, fileName, mimeType: file.type, sizeBytes: file.size, width: uploaded.width ?? null, height: uploaded.height ?? null, altText: altText || null, uploadedById: actor?.id ?? null } });
  // Documents are served through the website (/files/<id>/<name>), see src/app/files.
  if (isDocument) asset = await prisma.mediaAsset.update({ where: { id: asset.id }, data: { url: `/files/${asset.id}/${encodeURIComponent(fileName.replace(/\s+/g, "-"))}` } });
  await logAudit(actor, "upload", "MediaAsset", asset.id, fileName);
  return NextResponse.json({ id: asset.id, key: asset.key, url: asset.url, altText, fileName, kind: asset.kind });
}

// Library listing for the "Choose from library" picker.
export async function GET(request: Request) {
  const denied = await guardAdminRequest(request, { checkOrigin: false });
  if (denied) return denied;
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") === "DOCUMENT" ? "DOCUMENT" : "IMAGE";
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const assets = await prisma.mediaAsset.findMany({ where: { kind, ...(q ? { OR: [{ fileName: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }, { altText: { contains: q, mode: "insensitive" } }] } : {}) }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, url: true, key: true, fileName: true, title: true, altText: true } });
  return NextResponse.json({ assets });
}

export async function DELETE(request: Request) {
  const denied = await guardAdminRequest(request);
  if (denied) return denied;
  const storage = getMediaStorage();
  if (!storage) return NextResponse.json({ error: "Media storage is not configured. No file was deleted." }, { status: 503 });

  let body: { key?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid delete request." }, { status: 400 });
  }
  const key = typeof body.key === "string" ? body.key : "";
  if (!safeMediaKey(key) || !key.startsWith("school/")) return NextResponse.json({ error: "Invalid media key." }, { status: 400 });
  try {
    const usedBy = await findMediaReferences(key);
    if (usedBy.length) return NextResponse.json({ error: `This file is still used by: ${usedBy.join(", ")}.` }, { status: 409 });
    await storage.delete(key);
    await prisma.mediaAsset.deleteMany({ where: { key } });
  } catch {
    return NextResponse.json({ error: "The media provider could not remove this file." }, { status: 502 });
  }
  return NextResponse.json({ success: true });
}
