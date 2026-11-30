import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/home-sections";
import { RichText } from "@/lib/rich-text";

export type CmsPageView = { title: string; description: string | null; body: string | null; heroImageUrl: string | null; heroImageAlt: string | null };

// Public layout for pages created in Admin -> Pages.
export function CmsPage({ page, preview }: { page: CmsPageView; preview?: { backHref: string } }) {
  return <div id="top">
    {preview && <div className="preview-banner" role="status">Preview — this is how the page will look when published. <Link href={preview.backHref}>Back to editor</Link></div>}
    <SiteHeader />
    <main>
      <section className="page-hero"><div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><strong>{page.title}</strong></nav>
        <h1>{page.title}</h1>
        {page.description && <p className="page-hero-description">{page.description}</p>}
      </div></section>
      <article className="container cms-page-body">
        {page.heroImageUrl && <div className="cms-page-hero-image" role="img" aria-label={page.heroImageAlt || page.title} style={{ backgroundImage: `url("${page.heroImageUrl.replaceAll('"', "%22")}")` }} />}
        {page.body?.trim() ? <RichText source={page.body} /> : <p>This page has no content yet.</p>}
      </article>
    </main>
    <SiteFooter />
  </div>;
}
