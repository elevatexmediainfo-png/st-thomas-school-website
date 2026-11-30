import { v2 as cloudinary } from "cloudinary";
import { prisma } from "@/lib/prisma";
import { isDocumentKey } from "@/lib/media-storage";

export const runtime = "nodejs";

// Public download route for PDF documents stored in the Media Library.
// The Cloudinary account blocks public delivery of raw files, so documents are fetched
// server-side with a short-lived signed API URL and streamed to the visitor.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new Response("Not found", { status: 404 });
  const asset = await prisma.mediaAsset.findUnique({ where: { id }, select: { key: true, kind: true, fileName: true, mimeType: true } });
  if (!asset || asset.kind !== "DOCUMENT" || !isDocumentKey(asset.key)) return new Response("Not found", { status: 404 });
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return new Response("Document storage is not configured.", { status: 503 });
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
  const signed = cloudinary.utils.private_download_url(asset.key, "", { resource_type: "raw", type: "upload", expires_at: Math.floor(Date.now() / 1000) + 120 });
  const upstream = await fetch(signed);
  if (!upstream.ok || !upstream.body) return new Response("The document is temporarily unavailable.", { status: 502 });
  const fileName = asset.fileName.replace(/["\\\r\n]/g, "");
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
