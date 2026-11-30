import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { SportsPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/sports", { title: "Sports", description: "Explore the editable sports and physical education framework for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function SportsRoute() {
  return <SportsPage />;
}
