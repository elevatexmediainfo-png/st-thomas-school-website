import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { plainText } from "@/lib/rich-text";
import { notFound } from "next/navigation";
import { getPublishedNotice, NoticeDetailPage } from "@/components/news-events-pages";

type NoticeRouteProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: NoticeRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const notice = await getPublishedNotice(slug);
  if (!notice) return { title: "Notice not found", robots: { index: false } };
  return buildMetadata(`/news/notices/${slug}`, { title: notice.title, description: notice.description || plainText(notice.content, 160), image: notice.imageUrl, type: "article" });
}

export default async function NoticeDetailRoute({ params }: NoticeRouteProps) {
  const { slug } = await params;
  const notice = await getPublishedNotice(slug);
  if (!notice) notFound();
  return <NoticeDetailPage notice={notice} />;
}
