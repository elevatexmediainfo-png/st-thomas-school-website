import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { plainText } from "@/lib/rich-text";
import { notFound } from "next/navigation";
import { getPublishedNews, NewsDetailPage } from "@/components/news-events-pages";

type NewsRouteProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: NewsRouteProps): Promise<Metadata> {
	const { slug } = await params;
	const news = await getPublishedNews(slug);
	if (!news) return { title: "News not found", robots: { index: false } };
	return buildMetadata(`/news/${slug}`, { title: news.title, description: news.description || plainText(news.content, 160), image: news.imageUrl, type: "article" });
}

export default async function NewsDetailRoute({ params }: NewsRouteProps) {
	const { slug } = await params;
	const news = await getPublishedNews(slug);
	if (!news) notFound();
	return <NewsDetailPage news={news} />;
}