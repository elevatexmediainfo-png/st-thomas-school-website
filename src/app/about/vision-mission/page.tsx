import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { VisionMissionPage } from "@/components/about-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/about/vision-mission", { title: "Vision, Mission & Values", description: "Explore the editable vision, mission and core values of St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function VisionMissionRoute() {
  return <VisionMissionPage />;
}
