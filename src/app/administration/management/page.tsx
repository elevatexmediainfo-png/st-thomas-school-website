import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ManagementPage } from "@/components/administration-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/administration/management", { title: "School Management", description: "Explore the editable school management structure for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function ManagementRoute() {
  return <ManagementPage />;
}
