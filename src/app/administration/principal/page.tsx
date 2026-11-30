import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { PrincipalAdministrationPage } from "@/components/administration-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/administration/principal", { title: "Principal", description: "Principal profile and message for St. Thomas English School, Ruabandha, Bhilai." });
}

export default function PrincipalRoute() {
  return <PrincipalAdministrationPage />;
}
