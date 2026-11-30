import { LeadershipPage } from "@/components/leadership-pages";
import type { ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { getPublishedLeadership } from "@/lib/leadership";
import { LeadershipPreview } from "@/components/leadership-profiles";
import { prisma } from "@/lib/prisma";
import { $Enums } from "@/generated/prisma/client";

const facultyCategoryLabels: Record<string, string> = { TEACHING_FACULTY: "Teaching Faculty", ACADEMIC_COORDINATOR: "Academic Coordinators", ADMINISTRATIVE_STAFF: "Administrative Staff", SUPPORT_STAFF: "Support Staff" };

const administrationLinks = [
  ["Overview", "/administration"],
  ["Leadership & Management", "/leadership"],
  ["Principal", "/administration/principal"],
  ["Chairman / Director", "/administration/chairman-director"],
  ["Management", "/administration/management"],
  ["Faculty & Staff", "/administration/faculty-staff"],
] as const;

type LayoutProps = { children: ReactNode; title: string; description: string; current: string; eyebrow?: string };

function Breadcrumbs({ current }: { current: string }) {
  return <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/administration">Administration</Link><span aria-hidden="true">/</span><strong>{current}</strong></nav>;
}

function AdministrationLayout({ children, title, description, current, eyebrow = "Administration" }: LayoutProps) {
  return <div id="top"><SiteHeader /><main><section className="page-hero administration-page-hero"><div className="container"><Breadcrumbs current={current} /><p className="eyebrow light">{eyebrow}</p><h1>{title}</h1><p className="page-hero-description">{description}</p></div></section><div className="administration-page-nav"><div className="container"><p className="administration-page-nav-label">Explore administration</p><nav aria-label="Administration pages">{administrationLinks.map(([label, href]) => <Link className={label === current ? "is-current" : ""} href={href} key={href}>{label}</Link>)}</nav></div></div>{children}</main><SiteFooter /></div>;
}

function AdministrationIntro({ eyebrow, title, description, children }: { eyebrow: string; title: ReactNode; description: string; children?: ReactNode }) {
  return <section className="administration-content-section container"><div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><p>{description}</p></div>{children}</section>;
}

function AdministrationLinksCta() {
  return <section className="administration-links-cta"><div className="container"><p className="eyebrow">Continue exploring</p><h2>Meet the people<br /><em>behind the work.</em></h2><Link className="button button-dark" href="/administration/faculty-staff">Faculty &amp; staff <span aria-hidden="true">↗</span></Link></div></section>;
}

export async function AdministrationOverviewPage() {
  await connection();
  const [leadership, groups] = await Promise.all([
    getPublishedLeadership(),
    prisma.facultyMember.groupBy({ by: ["category"], where: { status: $Enums.PublicationStatus.PUBLISHED }, _count: true }),
  ]);
  return <AdministrationLayout title="School administration." description="The leadership, management and staff of the school." current="Overview" eyebrow="School administration">
    <LeadershipPreview profiles={leadership} />
    {groups.length > 0 && <AdministrationIntro eyebrow="Faculty & staff" title={<>People who help<br /><em>learning happen.</em></>} description="Our teaching and support staff, published by the school."><div className="administration-overview-grid">{groups.map((group) => <article className="administration-info-card" key={group.category}><span>{group._count}</span><h3>{facultyCategoryLabels[group.category] ?? group.category}</h3><Link className="text-link" href="/administration/faculty-staff">View <span aria-hidden="true">↗</span></Link></article>)}</div></AdministrationIntro>}
    <AdministrationLinksCta />
  </AdministrationLayout>;
}

export function PrincipalAdministrationPage() { return <LeadershipPage role="PRINCIPAL" />; }
export function ChairmanDirectorPage() { return <LeadershipPage role="CHAIRMAN" />; }
export function ManagementPage() { return <LeadershipPage />; }

export async function FacultyStaffPage() {
  await connection();
  const members = await prisma.facultyMember.findMany({ where: { status: $Enums.PublicationStatus.PUBLISHED }, orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { fullName: "asc" }] });
  const categories = (Object.keys(facultyCategoryLabels) as Array<keyof typeof facultyCategoryLabels>).map((category) => ({ category, label: facultyCategoryLabels[category], members: members.filter((member) => member.category === category) }));
  const thumb = (url: string) => url.includes("/image/upload/") ? url.replace("/image/upload/", "/image/upload/c_fill,g_face,w_320,h_400,q_auto,f_auto/") : url;
  return <AdministrationLayout title="The people who support school life." description="Teaching faculty, coordinators and staff of the school." current="Faculty & Staff"><AdministrationIntro eyebrow="Faculty directory" title={<>People who help<br /><em>learning happen.</em></>} description="Faculty and staff details are published by the school.">{members.length ? <div className="faculty-category-grid">{categories.filter((group) => group.members.length).map((group) => <section className="faculty-category" key={group.category}><h3>{group.label}</h3>{group.members.map((member) => <div className="faculty-card" key={member.id}><div className="faculty-photo-placeholder" role="img" aria-label={member.photoUrl ? member.photoAlt || `${member.fullName} photo` : `${member.fullName}`} style={member.photoUrl ? { backgroundImage: `url("${thumb(member.photoUrl).replaceAll('"', "%22")}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}>{!member.photoUrl && <span aria-hidden="true">{member.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>}</div><div><strong>{member.fullName}</strong><small>{member.designation}</small>{member.subject && <small>Subject: {member.subject}</small>}{member.department && <small>Department: {member.department}</small>}{member.qualification && <small>Qualification: {member.qualification}</small>}{member.experience && <small>Experience: {member.experience}</small>}</div></div>)}</section>)}</div> : <p className="home-content-empty">Faculty and staff profiles will be published here by the school.</p>}</AdministrationIntro></AdministrationLayout>;
}
