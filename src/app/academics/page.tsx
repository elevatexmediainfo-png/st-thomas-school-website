import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { AcademicsOverviewPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics", { title: "Academics", description: "Explore the editable academic overview for St. Thomas English School, Ruabandha, Bhilai." });
}

export default function AcademicsRoute() {
  return <AcademicsOverviewPage />;
}
