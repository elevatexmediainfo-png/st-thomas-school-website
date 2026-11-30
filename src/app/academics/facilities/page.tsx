import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { FacilitiesPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/facilities", { title: "Campus Facilities", description: "Explore campus facilities at St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function FacilitiesRoute() {
  return <FacilitiesPage />;
}
