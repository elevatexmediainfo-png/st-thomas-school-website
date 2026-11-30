import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { AboutOverviewPage } from "@/components/about-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/about", { title: "About School", description: "Learn about the educational approach and school community at St. Thomas English School, Ruabandha, Bhilai." });
}

export default function AboutPage() {
  return <AboutOverviewPage />;
}
