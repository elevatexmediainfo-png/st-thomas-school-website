import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { AdministrationOverviewPage } from "@/components/administration-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/administration", { title: "Administration", description: "Learn about the generic, editable administration structure of St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function AdministrationRoute() {
  return <AdministrationOverviewPage />;
}
