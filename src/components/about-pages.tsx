import type { ReactNode } from "react";
import Link from "next/link";
import { LeadershipPage } from "@/components/leadership-pages";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/home-sections";
import { getSiteSettings } from "@/lib/site";
import { RichText } from "@/lib/rich-text";

// About pages read everything from Admin -> Website Content / Site Settings / Contact Details.
function AboutPageLayout({ children, eyebrow, title, description, current }: { children: ReactNode; eyebrow: string; title: string; description?: string | null; current: string }) {
  return <div id="top"><SiteHeader /><main>
    <section className="page-hero"><div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span>{current === "Overview" ? <strong>About School</strong> : <><Link href="/about">About School</Link><span aria-hidden="true">/</span><strong>{current}</strong></>}</nav>
      <p className="eyebrow light">{eyebrow}</p><h1>{title}</h1>{description && <p className="page-hero-description">{description}</p>}
    </div></section>
    {children}
  </main><SiteFooter /></div>;
}

type CoreValue = { title: string; description?: string };
const coreValues = (value: unknown): CoreValue[] => Array.isArray(value) ? value.filter((v): v is CoreValue => Boolean(v) && typeof (v as CoreValue).title === "string" && Boolean((v as CoreValue).title)) : [];
const paragraphs = (text: string | null | undefined) => (text ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function AboutCta() {
  return <section className="about-cta"><div className="container"><p className="eyebrow">Continue exploring</p><h2>What guides<br /><em>our work.</em></h2><Link className="button button-light" href="/about/vision-mission">Vision, mission &amp; values <span aria-hidden="true">↗</span></Link></div></section>;
}

export async function AboutOverviewPage() {
  const site = await getSiteSettings();
  const s = site.settings;
  const history = paragraphs(s?.schoolHistory);
  const about = paragraphs(s?.aboutSchool);
  const facts = [["School", site.schoolName], ["Established", s?.establishmentYear], ["Address", site.location], ["Phone", site.phone], ["Email", site.email]].filter((f): f is [string, string] => Boolean(f[1]));
  return <AboutPageLayout eyebrow="About the school" title={site.schoolName} description={about[0] ?? history[0]} current="Overview">
    <section className="about-introduction container">
      <div className="about-side-label"><span className="eyebrow">About School</span><span className="vertical-rule" /></div>
      <div className="about-introduction-copy">
        <h2>{site.schoolName}</h2>
        {about.slice(history.length ? 0 : 1).map((p, i) => <p key={`a${i}`}>{p}</p>)}
        {history.length > 0 && <><h3>School History</h3>{history.map((p, i) => <p key={`h${i}`}>{p}</p>)}</>}
      </div>
      <div className="about-art" aria-hidden="true">{s?.motto && <span>{s.motto}</span>}{site.location && <small>{site.location}</small>}</div>
    </section>
    {s?.infrastructure && <section className="about-approach"><div className="container"><div className="section-heading"><div><p className="eyebrow">Infrastructure</p><h2>Our <em>campus.</em></h2></div></div><RichText source={s.infrastructure} /><Link className="text-link" href="/academics/facilities">View facilities <span aria-hidden="true">↗</span></Link></div></section>}
    {(s?.motto || facts.length > 0) && <section className="quick-facts-section container">
      <div className="quick-facts-heading">{s?.motto && <><p className="eyebrow">Motto</p><h2>{s.motto}</h2></>}{s?.mottoSupportText && <p>{s.mottoSupportText}</p>}</div>
      <div className="quick-facts-list">{facts.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    </section>}
    <AboutCta />
  </AboutPageLayout>;
}

export async function VisionMissionPage() {
  const site = await getSiteSettings();
  const s = site.settings;
  const values = coreValues(s?.coreValues);
  return <AboutPageLayout eyebrow="Vision, mission & values" title="Vision and Mission" description={`The Vision and Mission of ${site.schoolName}`} current="Vision & Mission">
    {(s?.vision || s?.mission) ? <section className="vision-mission-intro container">
      {s?.vision && <div className="vision-card"><p className="eyebrow">Our vision</p><h2>Vision</h2>{paragraphs(s.vision).map((p, i) => <p key={i}>{p}</p>)}</div>}
      {s?.mission && <div className="mission-card"><p className="eyebrow">Our mission</p><h2>Mission</h2>{paragraphs(s.mission).map((p, i) => <p key={i}>{p}</p>)}</div>}
    </section> : <section className="container resource-section"><p className="home-content-empty">The school&apos;s vision and mission will be published here.</p></section>}
    {values.length > 0 && <section className="values-section"><div className="container">
      <div className="section-heading"><div><p className="eyebrow">Core values</p><h2>How we show<br /><em>up each day.</em></h2></div></div>
      <div className="values-grid">{values.map((value, index) => <article className="value-card" key={`${value.title}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><h3>{value.title}</h3>{value.description && <p>{value.description}</p>}</article>)}</div>
    </div></section>}
    <AboutCta />
  </AboutPageLayout>;
}

export function PrincipalMessagePage() { return <LeadershipPage role="PRINCIPAL" />; }
export function ChairmanMessagePage() { return <LeadershipPage role="CHAIRMAN" />; }
