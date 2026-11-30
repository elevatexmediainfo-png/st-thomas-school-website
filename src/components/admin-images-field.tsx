"use client";

import { useRef, useState } from "react";

export type GalleryImage = { url: string; key?: string; alt?: string };
const thumb = (url: string) => url.includes("/image/upload/") ? url.replace("/image/upload/", "/image/upload/c_fill,w_240,h_180,q_auto,f_auto/") : url;

// Several supporting photos (facilities, sports), stored as JSON in one hidden field.
export function AdminImagesField({ name, label, initial }: { name: string; label: string; initial?: GalleryImage[] }) {
  const [images, setImages] = useState<GalleryImage[]>(initial ?? []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [library, setLibrary] = useState<{ id: string; url: string; key: string; fileName: string; altText: string | null }[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMessage("");
    const added: GalleryImage[] = [];
    for (const file of Array.from(files).slice(0, 12)) {
      const data = new FormData();
      data.set("file", file);
      try {
        const response = await fetch("/api/admin/media", { method: "POST", body: data });
        const result = await response.json() as { url?: string; key?: string; error?: string };
        if (response.ok && result.url) added.push({ url: result.url, key: result.key, alt: "" });
        else setMessage(result.error ?? "Some files could not be uploaded.");
      } catch { setMessage("Upload failed."); }
    }
    setImages((list) => [...list, ...added]);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  async function openLibrary() {
    const response = await fetch("/api/admin/media?kind=IMAGE");
    const result = await response.json() as { assets?: NonNullable<typeof library> };
    setLibrary(result.assets ?? []);
  }

  const move = (from: number, to: number) => setImages((list) => { if (to < 0 || to >= list.length) return list; const next = [...list]; const [it] = next.splice(from, 1); next.splice(to, 0, it); return next; });

  return <fieldset className="admin-media-field"><legend>{label}</legend>
    <input type="hidden" name={name} value={JSON.stringify(images)} />
    {images.length ? <div className="admin-media-grid">{images.map((image, index) => <div className="admin-media-tile" key={`${image.url}-${index}`}>
      <div className="admin-media-tile-preview" role="img" aria-label={image.alt || `Photo ${index + 1}`} style={{ backgroundImage: `url("${thumb(image.url).replaceAll('"', "%22")}")` }} />
      <div className="admin-media-tile-body">
        <input aria-label={`Alt text for photo ${index + 1}`} placeholder="Describe the photo" value={image.alt ?? ""} maxLength={240} onChange={(e) => setImages((list) => list.map((item, i) => i === index ? { ...item, alt: e.target.value } : item))} />
        <div className="admin-items-actions"><button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label="Move earlier">←</button><button type="button" onClick={() => move(index, index + 1)} disabled={index === images.length - 1} aria-label="Move later">→</button><button type="button" className="admin-danger-button" onClick={() => setImages((list) => list.filter((_, i) => i !== index))}>Remove</button></div>
      </div>
    </div>)}</div> : <p className="admin-form-note">No photos yet.</p>}
    <input ref={input} className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => upload(e.target.files)} />
    <div className="admin-media-actions"><button type="button" className="button button-outline-dark" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Uploading…" : "Upload photos"}</button><button type="button" className="button button-outline-dark" onClick={openLibrary}>Choose from library</button></div>
    {library && <div className="admin-library-picker"><div className="admin-library-picker-head"><strong>Media library</strong><button type="button" className="admin-link-button" onClick={() => setLibrary(null)}>Done</button></div><div className="admin-media-grid">{library.map((asset) => <button type="button" className="admin-media-tile" key={asset.id} onClick={() => setImages((list) => [...list, { url: asset.url, key: asset.key, alt: asset.altText ?? "" }])}><span className="admin-media-tile-preview" style={{ backgroundImage: `url("${thumb(asset.url).replaceAll('"', "%22")}")` }} /><span className="admin-media-tile-body"><strong>{asset.fileName}</strong></span></button>)}</div></div>}
    {message && <p className="admin-form-note" role="status">{message}</p>}
  </fieldset>;
}
