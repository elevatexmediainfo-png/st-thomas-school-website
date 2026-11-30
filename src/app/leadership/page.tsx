import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { LeadershipPage } from "@/components/leadership-pages";
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/leadership", { title: "Leadership & Management", description: "Messages and introductions from our school leadership and management." });
}
export default function Page() { return <LeadershipPage />; }
