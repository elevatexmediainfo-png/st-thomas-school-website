import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";
import { RichText, parseCards } from "@/lib/rich-text";
import { formatSchoolDate } from "@/lib/school-time";

// Academics pages are built from Admin -> Academics (AcademicSection rows) plus the
// Subjects, Academic Calendar, Co-curricular, Sports and Facilities modules.

const routeForKey = (key: string) => (key === "overview" ? "/academics" : `/academics/${key}`);

const getAcademicSections = cache(async () => {
  await connection();
  return prisma.academicSection.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] });
});

const navTitle: Record<string, string> = { overview: "Overview", classes: "Classes", curriculum: "Curriculum", subjects: "Subjects", "teaching-methodology": "Teaching methodology", "examination-system": "Examination system", "co-curricular-activities": "Co-curricular activities", "school-timings": "School timings", programs: "Programs" };

async function academicLinks() {
  const sections = await getAcademicSections();
  return [
    ...sections.filter((s) => s.key !== "programs").map((s) => ({ label: navTitle[s.key] ?? s.title.replace(/\.$/, ""), href: routeForKey(s.key) })),
    { label: "Academic calendar", href: "/academics/academic-calendar" },
    { label: "Sports", href: "/academics/sports" },
    { label: "Campus facilities", href: "/academics/facilities" },
  ];
}

async function AcademicLayout({ children, title, description, current, eyebrow = "Academics" }: { children: ReactNode; title: string; description?: string | null; current: string; eyebrow?: string }) {
  const links = await academicLinks();
  const currentLabel = links.find((l) => l.href === current)?.label ?? title;
  return <div id="top"><SiteHeader /><main>
    <section className="page-hero academic-page-hero"><div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span>{current === "/academics" ? <strong>Academics</strong> : <><Link href="/academics">Academics</Link><span aria-hidden="true">/</span><strong>{currentLabel}</strong></>}</nav>
      <p className="eyebrow light">{eyebrow}</p><h1>{title}</h1>{description && <p className="page-hero-description">{description}</p>}
    </div></section>
    <div className="academic-page-nav"><div className="container"><p className="academic-page-nav-label">Explore academics</p><nav aria-label="Academic pages">{links.map((link) => <Link className={link.href === current ? "is-current" : ""} aria-current={link.href === current ? "page" : undefined} href={link.href} key={link.href}>{link.label}</Link>)}</nav></div></div>
    {children}
  </main><SiteFooter /></div>;
}

function Cards({ items, numbered = true }: { items: { title: string; body?: string | null; meta?: string | null; imageUrl?: string | null; imageAlt?: string | null }[]; numbered?: boolean }) {
  return <div className="academic-list-grid">{items.map((item, index) => <article className="academic-info-card" key={`${item.title}-${index}`}>
    {item.meta ? <span>{item.meta}</span> : numbered && <span>{String(index + 1).padStart(2, "0")}</span>}
    <h3>{item.title}</h3>
    {item.imageUrl && <div className="facility-photo" role="img" aria-label={item.imageAlt || item.title} style={{ backgroundImage: `url("${item.imageUrl.replaceAll('"', "%22")}")` }} />}
    {item.body && <RichText source={item.body} className="rich-text rich-text-compact" />}
  </article>)}</div>;
}

// Body text written with "### Card title" headings renders as cards; anything else as formatted text.
function SectionBody({ body }: { body: string | null }) {
  const { intro, cards } = parseCards(body);
  return <>{intro && <RichText source={intro} />}{cards.length > 0 && <Cards items={cards.map((c) => ({ title: c.title, body: c.body }))} />}</>;
}

function Block({ eyebrow, title, children }: { eyebrow?: string; title?: string; children: ReactNode }) {
  return <section className="academic-content-section container">{(eyebrow || title) && <div className="section-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}{title && <h2>{title}</h2>}</div></div>}{children}</section>;
}

function Empty({ text }: { text: string }) {
  return <p className="home-content-empty">{text}</p>;
}

export async function AcademicSectionPage({ sectionKey }: { sectionKey: string }) {
  const sections = await getAcademicSections();
  const section = sections.find((s) => s.key === sectionKey);
  if (!section) notFound();
  const extra = await (async () => {
    if (sectionKey === "overview") {
      const programs = sections.find((s) => s.key === "programs");
      return programs ? <Block eyebrow="Academic programs" title={programs.title}><SectionBody body={programs.body} /></Block> : null;
    }
    if (sectionKey === "subjects") {
      const subjects = await prisma.subject.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
      return subjects.length ? <Block eyebrow="Subject list" title="Subjects offered"><Cards numbered={false} items={subjects.map((s) => ({ title: s.name, meta: [s.className, s.department].filter(Boolean).join(" · ") || null, body: s.description }))} /></Block> : null;
    }
    if (sectionKey === "co-curricular-activities") {
      const activities = await prisma.coCurricularActivity.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
      return activities.length ? <Block eyebrow="Activities" title="Clubs and activities"><Cards numbered={false} items={activities.map((a) => ({ title: a.name, meta: [a.category, a.ageGroup].filter(Boolean).join(" · "), body: a.description, imageUrl: a.imageUrl, imageAlt: a.imageAlt }))} /></Block> : null;
    }
    if (sectionKey === "classes") {
      const admissions = await prisma.admissionSetting.findUnique({ where: { id: "admissions" }, select: { isPublished: true, availableClasses: true } });
      const classes = admissions?.isPublished && Array.isArray(admissions.availableClasses) ? admissions.availableClasses.filter((c): c is string => typeof c === "string" && Boolean(c.trim())) : [];
      return classes.length ? <Block eyebrow="Admissions" title="Classes currently open for admission"><p className="academic-class-list">{classes.join(" · ")}</p><Link className="button button-dark" href="/admissions">Admission information <span aria-hidden="true">↗</span></Link></Block> : null;
    }
    return null;
  })();
  return <AcademicLayout title={section.title} description={section.summary} current={routeForKey(section.key)} eyebrow={sectionKey === "overview" ? "Academic overview" : "Academics"}>
    <Block><SectionBody body={section.body} /></Block>
    {extra}
  </AcademicLayout>;
}

export async function academicSectionMeta(sectionKey: string) {
  const section = (await getAcademicSections()).find((s) => s.key === sectionKey);
  return section ? { title: section.title, description: section.summary } : null;
}

export const AcademicsOverviewPage = () => <AcademicSectionPage sectionKey="overview" />;
export const ClassesPage = () => <AcademicSectionPage sectionKey="classes" />;
export const CurriculumPage = () => <AcademicSectionPage sectionKey="curriculum" />;
export const SubjectsPage = () => <AcademicSectionPage sectionKey="subjects" />;
export const TeachingMethodologyPage = () => <AcademicSectionPage sectionKey="teaching-methodology" />;
export const ExaminationSystemPage = () => <AcademicSectionPage sectionKey="examination-system" />;
export const CoCurricularPage = () => <AcademicSectionPage sectionKey="co-curricular-activities" />;

const entryLabels: Record<string, string> = { SESSION: "Academic session", TERM: "Term", EXAMINATION: "Examination", PTM: "Parent-teacher meeting", HOLIDAY: "Holiday" };

export async function AcademicCalendarPage() {
  await connection();
  const entries = await prisma.academicCalendarEntry.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ startDate: "asc" }, { sortOrder: "asc" }] });
  const range = (start: Date | null, end: Date | null) => !start ? "Date to be announced" : end && formatSchoolDate(end) !== formatSchoolDate(start) ? `${formatSchoolDate(start)} – ${formatSchoolDate(end)}` : formatSchoolDate(start);
  return <AcademicLayout title="Academic calendar." description="Key dates for the academic session." current="/academics/academic-calendar">
    <Block eyebrow="The year at a glance">{entries.length ? <div className="calendar-list">{entries.map((entry, index) => <article key={entry.id}><span className="calendar-number">{String(index + 1).padStart(2, "0")}</span><div><small>{entryLabels[entry.entryType] ?? entry.entryType}{entry.sessionName ? ` · ${entry.sessionName}` : ""}{entry.classes ? ` · ${entry.classes}` : ""}</small><h3>{entry.title}</h3>{entry.description && <p>{entry.description}</p>}</div><span className="calendar-date">{range(entry.startDate, entry.endDate)}</span></article>)}</div> : <Empty text="The academic calendar for the current session will be published here by the school." />}</Block>
  </AcademicLayout>;
}

type Photo = { url: string; alt?: string };
const photos = (value: unknown): Photo[] => Array.isArray(value) ? value.filter((p): p is Photo => Boolean(p) && typeof (p as Photo).url === "string") : [];

export async function SportsPage() {
  await connection();
  const [settings, sports] = await Promise.all([
    prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { sportsMessage: true, sportsMessageAuthorName: true, sportsMessageAuthorRole: true } }),
    prisma.sport.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { category: "asc" }, { name: "asc" }] }),
  ]);
  return <AcademicLayout title="Movement, teamwork and wellbeing." description="Sports and physical education at our school." current="/academics/sports">
    <Block eyebrow="Sports and physical education" title="Sports at school">{sports.length ? <div className="academic-list-grid">{sports.map((sport) => <article className="academic-info-card" key={sport.id}>
      <span>{[sport.category, sport.ageGroup].filter(Boolean).join(" · ")}</span><h3>{sport.name}</h3>
      {sport.imageUrl && <div className="facility-photo" role="img" aria-label={sport.imageAlt || sport.name} style={{ backgroundImage: `url("${sport.imageUrl.replaceAll('"', "%22")}")` }} />}
      {sport.description && <p>{sport.description}</p>}
      {sport.achievements && <><h4 className="academic-card-subheading">Achievements</h4><RichText source={sport.achievements} className="rich-text rich-text-compact" /></>}
      {photos(sport.images).length > 0 && <div className="card-photo-strip">{photos(sport.images).slice(0, 6).map((p, i) => <a key={i} href={p.url} target="_blank" rel="noopener noreferrer" aria-label={p.alt || `${sport.name} photo ${i + 1}`} style={{ backgroundImage: `url("${p.url.replaceAll('"', "%22")}")` }} />)}</div>}
    </article>)}</div> : <Empty text="Sports information will be published here by the school." />}</Block>
    {settings?.sportsMessage && <section className="message-section container">
      <article className="message-copy">
        <p className="eyebrow">Sports message</p>
        {settings.sportsMessage.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        {settings.sportsMessageAuthorName && <div className="signature"><span className="signature-mark">ST</span><span><strong>{settings.sportsMessageAuthorName}</strong>{settings.sportsMessageAuthorRole && <small>{settings.sportsMessageAuthorRole}</small>}</span></div>}
      </article>
    </section>}
  </AcademicLayout>;
}

export async function FacilitiesPage() {
  await connection();
  const facilities = await prisma.facility.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return <AcademicLayout title="Facilities that support learning." description="Spaces and services available to our students." current="/academics/facilities">
    <Block eyebrow="Campus facilities" title="Our campus">{facilities.length ? <div className="academic-list-grid">{facilities.map((facility) => <article className="academic-info-card" key={facility.id}>
      <span>{facility.icon ? `${facility.icon} ` : ""}{facility.category}</span><h3>{facility.name}</h3>
      {facility.imageUrl && <div className="facility-photo" role="img" aria-label={facility.imageAlt || `${facility.name} photo`} style={{ backgroundImage: `url("${facility.imageUrl.replaceAll('"', "%22")}")` }} />}
      {facility.description && <p>{facility.description}</p>}
      {photos(facility.images).length > 0 && <div className="card-photo-strip">{photos(facility.images).slice(0, 6).map((p, i) => <a key={i} href={p.url} target="_blank" rel="noopener noreferrer" aria-label={p.alt || `${facility.name} photo ${i + 1}`} style={{ backgroundImage: `url("${p.url.replaceAll('"', "%22")}")` }} />)}</div>}
    </article>)}</div> : <Empty text="Facility information will be published here by the school." />}</Block>
  </AcademicLayout>;
}
