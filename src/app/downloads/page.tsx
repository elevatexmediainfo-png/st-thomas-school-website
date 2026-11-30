import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { DownloadsPage } from "@/components/resource-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/downloads", { title: "Downloads", description: "Admission forms, circulars, calendars and other documents from St. Thomas English School, Ruabandha, Bhilai." });
}

export default async function DownloadsRoute({ searchParams }: PageProps<"/downloads">) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  return <DownloadsPage q={first(params.q)} category={first(params.category)} />;
}
