import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { SubjectsPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/subjects", { title: "Subjects", description: "Explore editable subject categories for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function SubjectsRoute() {
  return <SubjectsPage />;
}
