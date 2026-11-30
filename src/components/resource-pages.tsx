import { formatSchoolDate } from "@/lib/school-time";
import { liveDownloadWhere } from "@/lib/visibility";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteFooter } from "@/components/home-sections";
import { SiteHeader } from "@/components/site-header";
import type { DownloadRecord } from "@/content/admissions-resources-content";
import { prisma } from "@/lib/prisma";

function ResourceLayout({ children, title, description, current, eyebrow }: { children: ReactNode; title: string; description: string; current: string; eyebrow: string }) {
  return <div id="top"><SiteHeader /><main><section className="page-hero resource-page-hero"><div className="container"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><strong>{current}</strong></nav><p className="eyebrow light">{eyebrow}</p><h1>{title}</h1><p className="page-hero-description">{description}</p></div></section><div className="resource-nav"><div className="container"><p>Explore resources</p><nav aria-label="Resource pages"><Link className={current === "Admissions" ? "is-current" : ""} href="/admissions">Admissions</Link><Link className={current === "Downloads" ? "is-current" : ""} href="/downloads">Downloads</Link></nav></div></div>{children}</main><SiteFooter /></div>;
}

function ResourceFilter({ q, category, categories }: { q: string; category: string; categories: string[] }) {
  return <form className="listing-filter-bar resource-filter" action="/downloads#resource-results" method="get"><label htmlFor="resource-search">Search downloads<input id="resource-search" name="q" type="search" placeholder="Search downloads" defaultValue={q} /></label><label htmlFor="resource-category">Category<select id="resource-category" name="category" defaultValue={category}><option value="">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><button type="submit">Apply filters</button>{(q || category) && <Link href="/downloads#resource-results">Clear</Link>}</form>;
}

function DownloadCard({ item }: { item: DownloadRecord }) {
  return <article className="download-card"><div className="download-card-icon" aria-hidden="true">{item.fileType === "PDF" ? "PDF" : "DOC"}</div><div><div className="download-card-meta"><span>{item.category}</span>{item.publishDate && <small>{item.publishDate}</small>}</div><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}<div className="download-card-file"><span>{[item.fileType, item.fileSize].filter(Boolean).join(" · ")}</span><a className="button button-dark" href={item.file} target="_blank" rel="noopener noreferrer" aria-label={`Download ${item.title}`}>Download <span aria-hidden="true">↓</span></a></div></div></article>;
}

export async function DownloadsPage({ q = "", category = "" }: { q?: string; category?: string } = {}) {
  const term = q.trim().slice(0, 100);
  const [records, categoryRows] = await Promise.all([
    prisma.download.findMany({ where: { AND: [liveDownloadWhere(), ...(category ? [{ category }] : []), ...(term ? [{ OR: [{ title: { contains: term, mode: "insensitive" as const } }, { description: { contains: term, mode: "insensitive" as const } }] }] : [])] }, orderBy: [{ publishDate: "desc" }, { createdAt: "desc" }] }),
    prisma.download.findMany({ where: liveDownloadWhere(), distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
  ]);
  const items: DownloadRecord[] = records.map((item) => ({ id: item.id, title: item.title, category: item.category, description: item.description ?? "", file: item.fileUrl, fileType: item.fileType ?? "", fileSize: item.fileSize ?? "", publishDate: formatSchoolDate(item.publishDate), published: true }));
  return <ResourceLayout eyebrow="Downloads" title="Useful documents, clearly organised." description="Official school forms, circulars, calendars and other documents." current="Downloads"><section className="resource-section container"><div className="resource-intro"><div><p className="eyebrow">Document library</p><h2>Find what you<br /><em>need.</em></h2></div><p>The latest documents are listed first.</p></div><ResourceFilter q={term} category={category} categories={categoryRows.map((c) => c.category)} /><div className="download-grid" id="resource-results">{items.map((item) => <DownloadCard item={item} key={item.id} />)}</div>{items.length === 0 && <p className="home-content-empty">{term || category ? "No documents match your search." : "Documents will be published here by the school."}</p>}</section></ResourceLayout>;
}
