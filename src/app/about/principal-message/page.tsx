import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { PrincipalMessagePage } from "@/components/about-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/about/principal-message", { title: "Principal's Message", description: "Read the Principal's message placeholder for St. Thomas English School, Ruabandha, Bhilai." });
}

export default function PrincipalMessageRoute() {
  return <PrincipalMessagePage />;
}
