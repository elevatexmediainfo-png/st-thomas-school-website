import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { FacultyStaffPage } from "@/components/administration-pages";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata("/administration/faculty-staff", { title: "Faculty & Staff", description: "Editable faculty and staff directory placeholders for St. Thomas English School, Ruabandha, Bhilai.." });
}

export default function FacultyStaffRoute() {
  return <FacultyStaffPage />;
}
