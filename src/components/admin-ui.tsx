"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { RichText } from "@/lib/rich-text";

// Buttons that show progress while a server action runs, so staff never double-submit.
export function SubmitButton({ children, className = "button button-dark", name, value, confirm }: { children: ReactNode; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" name={name} value={value} disabled={pending} aria-busy={pending} onClick={(event) => { if (confirm && !window.confirm(confirm)) event.preventDefault(); }}>{pending ? "Saving…" : children}</button>;
}

export function StatusSelect({ value, name = "status", label = "Publishing status", publishAt, publishName = "publishAt", allowScheduled = true, showPublishAt = true }: { value?: string | null; name?: string; label?: string; publishAt?: string; publishName?: string; allowScheduled?: boolean; showPublishAt?: boolean }) {
  const [status, setStatus] = useState(value || "DRAFT");
  return <>
    <label>{label}<select name={name} value={status} onChange={(event) => setStatus(event.target.value)}>
      <option value="DRAFT">Draft (not visible)</option>
      <option value="PUBLISHED">Published</option>
      {allowScheduled && <option value="SCHEDULED">Scheduled (publish later)</option>}
      <option value="UNPUBLISHED">Unpublished (hidden)</option>
      <option value="ARCHIVED">Archived</option>
    </select></label>
    {allowScheduled && showPublishAt && status === "SCHEDULED" && <label>Publish on (IST)<input type="datetime-local" name={publishName} defaultValue={publishAt} required /></label>}
  </>;
}

const tools: { label: string; title: string; apply: (selected: string) => string }[] = [
  { label: "H", title: "Heading", apply: (t) => `\n## ${t || "Heading"}\n` },
  { label: "B", title: "Bold", apply: (t) => `**${t || "bold text"}**` },
  { label: "I", title: "Italic", apply: (t) => `*${t || "italic text"}*` },
  { label: "• List", title: "Bullet list", apply: (t) => `\n${(t || "List item").split("\n").map((line) => `- ${line}`).join("\n")}\n` },
  { label: "1. List", title: "Numbered list", apply: (t) => `\n${(t || "List item").split("\n").map((line, i) => `${i + 1}. ${line}`).join("\n")}\n` },
  { label: "Link", title: "Link", apply: (t) => `[${t || "link text"}](https://)` },
  { label: "Quote", title: "Quote", apply: (t) => `\n> ${t || "Quote"}\n` },
  { label: "Card", title: "Card heading (for card layouts)", apply: (t) => `\n### ${t || "Card title"}\nCard text\n` },
  { label: "Image", title: "Image (paste an image link from the Media Library)", apply: (t) => `\n![${t || "Describe the image"}](https://)\n` },
  { label: "Video", title: "YouTube video", apply: (t) => `\n@video(${t || "https://www.youtube.com/watch?v="})\n` },
];

// Simple, safe rich-text editor: a formatting toolbar over a textarea, with live preview.
export function RichTextEditor({ name, label, defaultValue, rows = 10, help, required }: { name: string; label: string; defaultValue?: string | null; rows?: number; help?: string; required?: boolean }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [preview, setPreview] = useState(false);
  const [recovered, setRecovered] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  // Autosave: unsaved text is kept in this browser and offered back if the page is closed by accident.
  const storageKey = useRef("");
  useEffect(() => {
    storageKey.current = `cms-autosave:${window.location.pathname}${window.location.search}:${name}`;
    const saved = window.localStorage.getItem(storageKey.current);
    const restore = saved !== null && saved !== (defaultValue ?? "") ? saved : null;
    if (restore === null && saved !== null) window.localStorage.removeItem(storageKey.current);
    const form = area.current?.form;
    const clear = () => window.localStorage.removeItem(storageKey.current);
    form?.addEventListener("submit", clear);
    const timer = window.setTimeout(() => setRecovered(restore), 0);
    return () => { form?.removeEventListener("submit", clear); window.clearTimeout(timer); };
  }, [name, defaultValue]);
  function update(next: string) {
    setValue(next);
    if (!storageKey.current) return;
    if (next === (defaultValue ?? "")) window.localStorage.removeItem(storageKey.current);
    else window.localStorage.setItem(storageKey.current, next);
  }
  function apply(index: number) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const inserted = tools[index].apply(value.slice(start, end));
    const next = value.slice(0, start) + inserted + value.slice(end);
    update(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + inserted.length, start + inserted.length); });
  }
  return <div className="admin-rich-editor">
    <div className="admin-rich-editor-head"><span className="admin-rich-label">{label}</span><div className="admin-rich-toolbar" role="toolbar" aria-label={`${label} formatting`}>{tools.map((tool, i) => <button type="button" key={tool.title} title={tool.title} aria-label={tool.title} onClick={() => apply(i)} disabled={preview}>{tool.label}</button>)}<button type="button" className={preview ? "is-active" : ""} aria-pressed={preview} onClick={() => setPreview((p) => !p)}>{preview ? "Edit" : "Preview"}</button></div></div>
    <textarea ref={area} name={name} rows={rows} value={value} required={required} onChange={(event) => update(event.target.value)} hidden={preview} aria-label={label} />
    {recovered !== null && <p className="admin-feedback is-warning" role="status">Unsaved text from your last visit was found. <button type="button" className="admin-link-button" onClick={() => { update(recovered); setRecovered(null); }}>Restore it</button> <button type="button" className="admin-link-button" onClick={() => { window.localStorage.removeItem(storageKey.current); setRecovered(null); }}>Discard</button></p>}
    {preview && <div className="admin-rich-preview">{value.trim() ? <RichText source={value} /> : <p className="admin-form-note">Nothing to preview yet.</p>}</div>}
    {help && <p className="admin-form-note">{help}</p>}
  </div>;
}

// Drag-and-drop ordering with keyboard-accessible Move up / Move down buttons.
// Submits the new order as a comma-separated list of ids in a hidden "order" field.
// Give it a `key` derived from the saved order so it resets after saving.
export function SortableList({ items, children }: { items: { id: string; label: string; meta?: string; muted?: boolean }[]; children?: ReactNode }) {
  const [order, setOrder] = useState(items);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setOrder(next);
    setDirty(true);
  };
  return <div className="admin-sortable">
    <input type="hidden" name="order" value={order.map((item) => item.id).join(",")} />
    <ol>{order.map((item, index) => <li key={item.id} draggable onDragStart={() => setDragging(index)} onDragOver={(event) => { event.preventDefault(); if (dragging !== null && dragging !== index) { move(dragging, index); setDragging(index); } }} onDragEnd={() => setDragging(null)} className={`${dragging === index ? "is-dragging" : ""} ${item.muted ? "is-muted" : ""}`}>
      <span className="admin-sortable-handle" aria-hidden="true">⠿</span>
      <span className="admin-sortable-label"><strong>{item.label}</strong>{item.meta && <small>{item.meta}</small>}</span>
      <span className="admin-sortable-buttons"><button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move ${item.label} up`}>↑</button><button type="button" onClick={() => move(index, index + 1)} disabled={index === order.length - 1} aria-label={`Move ${item.label} down`}>↓</button></span>
    </li>)}</ol>
    {dirty && <p className="admin-form-note" role="status">Order changed — save to apply.</p>}
    {children}
  </div>;
}

// Repeating "card" items (title, description, link) stored as JSON in one hidden field.
export function ItemsEditor({ name, defaultValue, withLink = true, itemLabel = "Item" }: { name: string; defaultValue?: { title: string; description?: string; href?: string }[]; withLink?: boolean; itemLabel?: string }) {
  const [items, setItems] = useState(defaultValue?.length ? defaultValue : []);
  const update = (index: number, key: "title" | "description" | "href", value: string) => setItems((list) => list.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const move = (from: number, to: number) => setItems((list) => { if (to < 0 || to >= list.length) return list; const next = [...list]; const [it] = next.splice(from, 1); next.splice(to, 0, it); return next; });
  return <fieldset className="admin-items-editor"><legend>{itemLabel}s</legend>
    <input type="hidden" name={name} value={JSON.stringify(items.filter((item) => item.title.trim()))} />
    {items.length === 0 && <p className="admin-form-note">No {itemLabel.toLowerCase()}s yet.</p>}
    {items.map((item, index) => <div className="admin-items-row" key={index}>
      <label>Title<input value={item.title} maxLength={120} onChange={(e) => update(index, "title", e.target.value)} /></label>
      <label>Description<textarea rows={2} value={item.description ?? ""} maxLength={400} onChange={(e) => update(index, "description", e.target.value)} /></label>
      {withLink && <label>Link (optional)<input value={item.href ?? ""} maxLength={300} placeholder="/admissions" onChange={(e) => update(index, "href", e.target.value)} /></label>}
      <div className="admin-items-actions"><button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label="Move up">↑</button><button type="button" onClick={() => move(index, index + 1)} disabled={index === items.length - 1} aria-label="Move down">↓</button><button type="button" className="admin-danger-button" onClick={() => setItems((list) => list.filter((_, i) => i !== index))}>Remove</button></div>
    </div>)}
    <button type="button" className="button button-outline-dark" onClick={() => setItems((list) => [...list, { title: "", description: "", href: "" }])}>Add {itemLabel.toLowerCase()}</button>
  </fieldset>;
}

// Reusable PDF/document upload field (stores URL + key + file name in hidden inputs).
export function AdminDocumentField({ label, urlName, keyName, fileNameName, initialUrl, initialKey, initialName, help }: { label: string; urlName: string; keyName: string; fileNameName?: string; initialUrl?: string | null; initialKey?: string | null; initialName?: string | null; help?: string }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [key, setKey] = useState(initialKey ?? "");
  const [fileName, setFileName] = useState(initialName ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", body: data });
      const result = await response.json() as { url?: string; key?: string; fileName?: string; error?: string };
      if (!response.ok || !result.url || !result.key) { setMessage(result.error ?? "Upload failed."); return; }
      setUrl(result.url); setKey(result.key); setFileName(result.fileName ?? file.name); setMessage("Document uploaded. Save the form to apply.");
    } catch { setMessage("Upload is currently unavailable."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  return <fieldset className="admin-media-field admin-document-field"><legend>{label}</legend>
    <input type="hidden" name={urlName} value={url} /><input type="hidden" name={keyName} value={key} />{fileNameName && <input type="hidden" name={fileNameName} value={fileName} />}
    {url ? <p className="admin-document-current">📄 <a href={url} target="_blank" rel="noopener noreferrer">{fileName || "Current document"}</a></p> : <p className="admin-form-note">No document attached.</p>}
    <label>Or paste a document link<input value={url} onChange={(event) => { setUrl(event.target.value); setKey(""); }} placeholder="https://…" /></label>
    <input ref={input} className="sr-only" type="file" accept="application/pdf" onChange={(event) => upload(event.target.files?.[0])} />
    <div className="admin-media-actions"><button type="button" className="button button-outline-dark" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Uploading…" : url ? "Replace PDF" : "Upload PDF"}</button>{url && <button type="button" className="admin-danger-button" disabled={busy} onClick={() => { setUrl(""); setKey(""); setFileName(""); setMessage("Document will be removed when you save."); }}>Remove</button>}</div>
    {message && <p className="admin-form-note" role="status">{message}</p>}
    {help && <p className="admin-form-note">{help}</p>}
  </fieldset>;
}
