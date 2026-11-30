import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { ChairmanDirectorPage } from "@/components/administration-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/administration/chairman-director", { title: "Chairman / Director", description: "Chairman or Director profile and message for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function ChairmanDirectorRoute() {
  return <ChairmanDirectorPage />;
}
