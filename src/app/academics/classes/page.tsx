import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ClassesPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/classes", { title: "Classes", description: "Explore the editable class-level structure for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function ClassesRoute() {
  return <ClassesPage />;
}
