import type { Metadata } from "next";
import { HomePage } from "@/components/home-sections";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/");
}

export default function Home() {
  return <HomePage />;
}
