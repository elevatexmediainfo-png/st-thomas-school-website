import type { Metadata } from "next";
import { AcademicSectionPage, academicSectionMeta } from "@/components/academic-pages";
import { buildMetadata } from "@/lib/seo";

// Extra academic sections created in Admin -> Academics (e.g. /academics/school-timings).
export async function generateMetadata({ params }: PageProps<"/academics/[key]">): Promise<Metadata> {
  const { key } = await params;
  const meta = await academicSectionMeta(key);
  return meta ? buildMetadata(`/academics/${key}`, { title: meta.title.replace(/\.$/, ""), description: meta.description }) : { title: "Not found", robots: { index: false } };
}

export default async function AcademicCustomPage({ params }: PageProps<"/academics/[key]">) {
  const { key } = await params;
  return <AcademicSectionPage sectionKey={key} />;
}
