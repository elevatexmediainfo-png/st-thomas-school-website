import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ExaminationSystemPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/examination-system", { title: "Examination System", description: "Explore the editable assessment and examination structure for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function ExaminationSystemRoute() {
  return <ExaminationSystemPage />;
}
