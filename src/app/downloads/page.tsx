import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { DownloadsPage } from "@/components/resource-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/downloads", { title: "Downloads", description: "Browse the editable downloads library for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function DownloadsRoute() {
  return <DownloadsPage />;
}
