import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { connection } from "next/server";
import { CmsPage } from "@/components/cms-page";
import { prisma } from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { plainText } from "@/lib/rich-text";
import { livePageWhere } from "@/lib/visibility";

const getLivePage = cache(async (slug: string) => {
  await connection();
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  return prisma.page.findFirst({ where: { slug, ...livePageWhere() } });
});

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getLivePage(slug);
  if (!page) return { title: "Page not found", robots: { index: false } };
  return buildMetadata(`/pages/${slug}`, { title: page.seoTitle || page.title, description: page.seoDescription || page.description || plainText(page.body, 160), image: page.ogImageUrl || page.heroImageUrl, noIndex: page.noIndex, canonical: page.canonicalUrl });
}

export default async function PublicCmsPage({ params }: PageProps<"/pages/[slug]">) {
  const { slug } = await params;
  const page = await getLivePage(slug);
  if (!page) notFound();
  return <CmsPage page={page} />;
}
