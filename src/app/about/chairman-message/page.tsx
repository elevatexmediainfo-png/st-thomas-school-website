import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ChairmanMessagePage } from "@/components/about-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/about/chairman-message", { title: "Chairman's Message", description: "Read the Chairman or Director's message for St. Thomas English School, Ruabandha, Bhilai." });
}

export default function ChairmanMessageRoute() {
  return <ChairmanMessagePage />;
}
