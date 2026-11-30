import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { TeachingMethodologyPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/teaching-methodology", { title: "Teaching Methodology", description: "Explore the editable teaching methodology framework for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function TeachingMethodologyRoute() {
  return <TeachingMethodologyPage />;
}
