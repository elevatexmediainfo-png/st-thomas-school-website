import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { NoticesPage } from "@/components/news-events-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/news/notices", { title: "Notices", description: "Browse the editable notice board and archive for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function NoticesRoute() {
  return <NoticesPage />;
}
