import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { CoCurricularPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/co-curricular-activities", { title: "Co-curricular Activities", description: "Explore editable co-curricular activity categories for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function CoCurricularRoute() {
  return <CoCurricularPage />;
}
