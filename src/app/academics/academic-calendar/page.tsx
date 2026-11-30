import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { AcademicCalendarPage } from "@/components/academic-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/academics/academic-calendar", { title: "Academic Calendar", description: "View the placeholder academic calendar structure for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function AcademicCalendarRoute() {
  return <AcademicCalendarPage />;
}
