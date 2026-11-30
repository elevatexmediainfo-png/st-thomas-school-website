import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { GalleryPage } from "@/components/gallery-pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/gallery", { title: "Gallery", description: "Explore the editable gallery album structure for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function GalleryRoute() {
  return <GalleryPage />;
}
