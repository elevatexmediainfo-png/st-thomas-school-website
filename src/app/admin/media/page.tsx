import Link from "next/link";
import { AdminShell, AdminTableEmpty } from "@/components/admin-shell";
import { AdminFeedback } from "@/components/admin-feedback";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { AdminMediaUploader, CopyUrlButton } from "@/components/admin-media-uploader";
import { SubmitButton } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin-auth";
import { findMediaReferences } from "@/lib/media-cleanup";
import { prisma } from "@/lib/prisma";
import { formatSchoolDateTime } from "@/lib/school-time";
import { deleteMediaAsset, updateMediaDetails } from "./actions";

const PAGE_SIZE = 36;
const size = (bytes: number) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
// Cloudinary thumbnails: resized + auto-compressed for fast previews.
const thumb = (url: string) => url.includes("/image/upload/") ? url.replace("/image/upload/", "/image/upload/c_fill,w_360,h_270,q_auto,f_auto/") : url;

export default async function MediaLibraryPage({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string; page?: string; view?: string; result?: string; error?: string }> }) {
  await requireAdmin("media");
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const kind: "IMAGE" | "DOCUMENT" | undefined = query.kind === "IMAGE" || query.kind === "DOCUMENT" ? query.kind : undefined;
  const q = query.q?.trim().slice(0, 100);
  const where = { ...(kind ? { kind } : {}), ...(q ? { OR: [{ fileName: { contains: q, mode: "insensitive" as const } }, { title: { contains: q, mode: "insensitive" as const } }, { altText: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const [assets, total, viewed] = await Promise.all([
    prisma.mediaAsset.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.mediaAsset.count({ where }),
    query.view ? prisma.mediaAsset.findUnique({ where: { id: query.view } }) : null,
  ]);
  const usedBy = viewed ? await findMediaReferences(viewed.key) : [];
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (params: Record<string, string | number | undefined>) => `/admin/media?${new URLSearchParams(Object.entries({ q, kind, ...params }).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString()}`;

  return <AdminShell title="Media Library" description="Upload photos and PDF documents once, then reuse them anywhere on the website.">
    <AdminFeedback result={query.result} error={query.error === "provider" ? undefined : query.error} />
    {query.error === "provider" && <p className="admin-feedback is-error" role="alert">The media provider could not delete the file. Please try again later.</p>}
    <section className="admin-card"><AdminMediaUploader /></section>

    {viewed && <section className="admin-card" id="details">
      <h2>File details</h2>
      <div className="admin-two-column" style={{ padding: 0 }}>
        <div>{viewed.kind === "IMAGE" ? <div className="admin-media-tile-preview" role="img" aria-label={viewed.altText || viewed.fileName} style={{ backgroundImage: `url("${thumb(viewed.url)}")` }} /> : <div className="admin-media-tile-preview">PDF</div>}</div>
        <div>
          <dl className="admin-detail-list">
            <dt>File</dt><dd>{viewed.fileName}</dd>
            <dt>Type</dt><dd>{viewed.mimeType}</dd>
            <dt>Size</dt><dd>{size(viewed.sizeBytes)}{viewed.width && viewed.height ? ` · ${viewed.width} × ${viewed.height} px` : ""}</dd>
            <dt>Uploaded</dt><dd>{formatSchoolDateTime(viewed.createdAt)}</dd>
            <dt>Used by</dt><dd>{usedBy.length ? usedBy.join(", ") : "Not used anywhere yet"}</dd>
            <dt>Link</dt><dd><a href={viewed.url} target="_blank" rel="noopener noreferrer">Open file ↗</a> <CopyUrlButton url={viewed.url} /></dd>
          </dl>
          <form className="admin-form" action={updateMediaDetails}>
            <input type="hidden" name="id" value={viewed.id} />
            <label>Title<input name="title" maxLength={160} defaultValue={viewed.title ?? ""} /></label>
            {viewed.kind === "IMAGE" && <label>Alt text (describes the image for screen readers)<input name="altText" maxLength={240} defaultValue={viewed.altText ?? ""} /></label>}
            <div className="admin-form-actions"><SubmitButton>Save details</SubmitButton></div>
          </form>
          <p className="admin-form-note">To replace an image on a page, open that page&apos;s editor and use <strong>Replace image</strong>. Files that are still used cannot be deleted.</p>
          {usedBy.length === 0 && <AdminDeleteButton action={deleteMediaAsset} id={viewed.id} label={viewed.fileName} />}
        </div>
      </div>
    </section>}

    <form className="admin-filter-bar" method="get">
      <label>Search<input name="q" defaultValue={q} placeholder="File name, title or alt text" /></label>
      <label>Type<select name="kind" defaultValue={kind ?? ""}><option value="">All files</option><option value="IMAGE">Images</option><option value="DOCUMENT">PDF documents</option></select></label>
      <button className="button button-dark" type="submit">Filter</button>
      {(q || kind) && <Link className="admin-link-button" href="/admin/media">Clear</Link>}
    </form>

    <section className="admin-card">
      <p className="admin-form-note">{total} file{total === 1 ? "" : "s"}. Files uploaded before the library existed are not listed here but remain on the website.</p>
      {assets.length ? <div className="admin-media-grid">{assets.map((asset) => <Link key={asset.id} className="admin-media-tile" href={link({ page, view: asset.id }) + "#details"}>
        {asset.kind === "IMAGE" ? <div className="admin-media-tile-preview" role="img" aria-label={asset.altText || asset.fileName} style={{ backgroundImage: `url("${thumb(asset.url)}")` }} /> : <div className="admin-media-tile-preview">PDF</div>}
        <div className="admin-media-tile-body"><strong>{asset.title || asset.fileName}</strong><small>{size(asset.sizeBytes)} · {formatSchoolDateTime(asset.createdAt)}</small></div>
      </Link>)}</div> : <AdminTableEmpty message={q || kind ? "No files match your search." : "Upload your first photo or PDF above."} />}
      {pages > 1 && <nav className="admin-pagination" aria-label="Media pages">{page > 1 && <Link className="admin-link-button" href={link({ page: page - 1 })}>← Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="admin-link-button" href={link({ page: page + 1 })}>Next →</Link>}</nav>}
    </section>
  </AdminShell>;
}
