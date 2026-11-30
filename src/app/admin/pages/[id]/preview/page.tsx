import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsPage, type CmsPageView } from "@/components/cms-page";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Page preview", robots: { index: false, follow: false } };

// Admin-only preview, including drafts and unpublished revisions.
export default async function PagePreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("content");
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();
  const draft = page.draft && typeof page.draft === "object" ? page.draft as Partial<CmsPageView> : {};
  return <CmsPage page={{ ...page, ...draft }} preview={{ backHref: `/admin/pages/${page.id}` }} />;
}
