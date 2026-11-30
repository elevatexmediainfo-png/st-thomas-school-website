"use client";

import { useRef, useState } from "react";

type Props = {
  label: string;
  urlName: string;
  keyName: string;
  altName: string;
  initialUrl?: string | null;
  initialKey?: string | null;
  initialAlt?: string | null;
  placement?: string;
  recommendedDimensions?: string;
  aspectRatio?: string;
  guidance?: string;
  onBusyChange?: (busy: boolean) => void;
};

export function AdminMediaField({ label, urlName, keyName, altName, initialUrl, initialKey, initialAlt, placement, recommendedDimensions, aspectRatio, guidance, onBusyChange }: Props) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [key, setKey] = useState(initialKey ?? "");
  const [altText, setAltText] = useState(initialAlt ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState<{ id: string; url: string; key: string; fileName: string; title: string | null; altText: string | null }[] | null>(null);

  async function openLibrary() {
    setMessage("");
    try {
      const response = await fetch("/api/admin/media?kind=IMAGE");
      const result = await response.json() as { assets?: NonNullable<typeof library>; error?: string };
      if (!response.ok || !result.assets) { setMessage(result.error ?? "The library could not be loaded."); return; }
      setLibrary(result.assets);
    } catch {
      setMessage("The library could not be loaded.");
    }
  }

  function choose(asset: NonNullable<typeof library>[number]) {
    setUrl(asset.url);
    setKey(asset.key);
    if (!altText && asset.altText) setAltText(asset.altText);
    setLibrary(null);
    setMessage("Image selected from the library. Save the form to apply.");
  }

  async function upload(file?: File) {
    if (!file) return;
    setMessage("");
    setBusy(true);
    onBusyChange?.(true);
    try {
      const data = new FormData();
      data.set("file", file);
      data.set("altText", altText);
      const response = await fetch("/api/admin/media", { method: "POST", body: data });
      const result = await response.json() as { url?: string; key?: string; error?: string };
      if (!response.ok || !result.url || !result.key) {
        setMessage(result.error ?? "Upload could not be completed.");
        return;
      }
      setUrl(result.url);
      setKey(result.key);
      setMessage("Image uploaded.");
    } catch {
      setMessage("Upload is currently unavailable.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function remove() {
  setUrl("");
  setKey("");
  setAltText("");
  setMessage("Image reference will be removed when you save this record.");
  }

  return <fieldset className="admin-media-field">
    <legend>{label}</legend>
    {placement && recommendedDimensions && aspectRatio && guidance && <p className="admin-media-guidance"><strong>Appears:</strong> {placement}<br /><strong>Recommended:</strong> {recommendedDimensions}<br /><strong>Aspect ratio:</strong> {aspectRatio}<br /><strong>Best for:</strong> {guidance}</p>}
    <input type="hidden" name={urlName} value={url} />
    <input type="hidden" name={keyName} value={key} />
    {url ? <div className="admin-media-preview" role="img" aria-label={altText || `${label} preview`} style={{ backgroundImage: `url("${url.replaceAll('"', "%22")}")` }} /> : <div className="admin-media-preview is-empty" role="img" aria-label={`${label} placeholder`}>Image placeholder</div>}
    <label>Image URL<input value={url} onChange={(event) => { setUrl(event.target.value); setKey(""); }} placeholder="Optional HTTPS URL or uploaded media" /></label>
    <label>Alt text<input name={altName} value={altText} maxLength={240} onChange={(event) => setAltText(event.target.value)} placeholder="Describe the image for accessibility" /></label>
    <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => upload(event.target.files?.[0])} />
    <div className="admin-media-actions"><button type="button" className="button button-outline-dark" disabled={busy} onClick={() => fileInput.current?.click()}>{busy ? "Working..." : url ? "Replace image" : "Upload image"}</button><button type="button" className="button button-outline-dark" disabled={busy} onClick={openLibrary}>Choose from library</button>{url && <button type="button" className="admin-danger-button" disabled={busy} onClick={remove}>Remove image</button>}</div>
    {library && <div className="admin-library-picker" role="dialog" aria-label="Choose an image from the media library"><div className="admin-library-picker-head"><strong>Media library</strong><button type="button" className="admin-link-button" onClick={() => setLibrary(null)}>Close</button></div>{library.length ? <div className="admin-media-grid">{library.map((asset) => <button type="button" key={asset.id} className="admin-media-tile" onClick={() => choose(asset)}><span className="admin-media-tile-preview" style={{ backgroundImage: `url("${asset.url.replace("/image/upload/", "/image/upload/c_fill,w_300,h_225,q_auto,f_auto/").replaceAll('"', "%22")}")` }} /><span className="admin-media-tile-body"><strong>{asset.title || asset.fileName}</strong></span></button>)}</div> : <p className="admin-form-note">The library is empty. Upload images in Media Library or with “Upload image”.</p>}</div>}
    {message && <p className="admin-form-note" role="status">{message}</p>}
    <p className="admin-form-note">Uploads use the configured server-side media provider. Manual HTTPS URLs may also be entered.</p>
  </fieldset>;
}
