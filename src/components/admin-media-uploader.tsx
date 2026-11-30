"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

// Multi-file upload for the Media Library. Each file is validated server-side.
export function AdminMediaUploader() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ name: string; state: "uploading" | "done" | "error"; message?: string }[]>([]);
  const [dragging, setDragging] = useState(false);

  async function upload(files: FileList | File[] | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 20);
    setStatus(list.map((file) => ({ name: file.name, state: "uploading" })));
    for (const [index, file] of list.entries()) {
      const data = new FormData();
      data.set("file", file);
      try {
        const response = await fetch("/api/admin/media", { method: "POST", body: data });
        const result = await response.json() as { error?: string };
        setStatus((current) => current.map((item, i) => i === index ? { ...item, state: response.ok ? "done" : "error", message: result.error } : item));
      } catch {
        setStatus((current) => current.map((item, i) => i === index ? { ...item, state: "error", message: "Upload failed." } : item));
      }
    }
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return <div className={`admin-dropzone${dragging ? " is-dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); upload(event.dataTransfer.files); }}>
    <p><strong>Drop images or PDFs here</strong> or</p>
    <input ref={input} className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,application/pdf" onChange={(event) => upload(event.target.files)} id="media-upload" />
    <label htmlFor="media-upload" className="button button-dark">Choose files</label>
    <p className="admin-form-note">Images: JPG, PNG, WebP or AVIF up to 8 MB (compressed and resized automatically when shown). PDFs up to 15 MB.</p>
    {status.length > 0 && <ul className="admin-upload-list">{status.map((item, i) => <li key={i} className="admin-upload-item"><span>{item.name}</span><span>{item.state === "uploading" ? "Uploading…" : item.state === "done" ? "Uploaded ✓" : item.message || "Failed"}</span></li>)}</ul>}
  </div>;
}

export function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" className="admin-link-button" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy link"}</button>;
}
