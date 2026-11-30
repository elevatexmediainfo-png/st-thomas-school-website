import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { NewsPage } from "@/components/news-events-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/news", { title: "News & Notices", description: "Published school news from St. Thomas English School, Ruabandha, Bhilai." });
}

export default function NewsRoute() {
  return <NewsPage />;
}
