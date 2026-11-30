import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { CurriculumPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/curriculum", { title: "Curriculum", description: "Learn about the editable curriculum approach for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function CurriculumRoute() {
  return <CurriculumPage />;
}
