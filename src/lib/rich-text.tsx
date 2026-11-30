import type { ReactNode } from "react";

// A deliberately small, safe formatting language for CMS content (a Markdown subset).
// Output is built from React elements only: no HTML from the database is ever injected.
//   # / ## / ### headings, - or * bullet lists, 1. numbered lists, > quotes, --- divider,
//   **bold**, *italic*, [link text](https://...), ![alt text](https://image-url) on its own line,
//   @video(https://www.youtube.com/watch?v=...) on its own line embeds a YouTube video,
//   blank line = new paragraph.

export function safeHref(value: string): string | null {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (href.startsWith("#")) return href;
  if (/^(mailto:|tel:)/i.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (match[2]) nodes.push(<strong key={key}>{match[2]}</strong>);
    else if (match[3]) nodes.push(<em key={key}>{match[3]}</em>);
    else if (match[4]) {
      const href = safeHref(match[5]);
      const external = href?.startsWith("http");
      nodes.push(href ? <a key={key} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{match[4]}</a> : match[4]);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

type Block =
  | { kind: "h"; level: 2 | 3 | 4; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "img"; alt: string; src: string }
  | { kind: "video"; id: string }
  | { kind: "hr" };

export function parseRichText(source: string | null | undefined): Block[] {
  const blocks: Block[] = [];
  const lines = (source ?? "").replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  const flush = () => { if (paragraph.length) { blocks.push({ kind: "p", text: paragraph.join(" ") }); paragraph = []; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    const video = /^@video\((\S+)\)$/.exec(line);
    const videoId = video ? youtubeId(video[1]) : null;
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (heading) { flush(); blocks.push({ kind: "h", level: (heading[1].length + 1) as 2 | 3 | 4, text: heading[2] }); }
    else if (image) { flush(); blocks.push({ kind: "img", alt: image[1], src: image[2] }); }
    else if (videoId) { flush(); blocks.push({ kind: "video", id: videoId }); }
    else if (/^(-{3,}|\*{3,})$/.test(line)) { flush(); blocks.push({ kind: "hr" }); }
    else if (bullet || numbered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const text = (bullet ?? numbered)![1];
      const previous = blocks[blocks.length - 1];
      if (previous && previous.kind === kind) previous.items.push(text);
      else blocks.push({ kind, items: [text] });
    } else if (line.startsWith(">")) { flush(); blocks.push({ kind: "quote", text: line.replace(/^>\s?/, "") }); }
    else paragraph.push(line);
  }
  flush();
  return blocks;
}

// Only YouTube is embedded (privacy-enhanced domain); the ID is strictly validated.
export function youtubeId(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const id = host === "youtu.be" ? url.pathname.slice(1) : host === "youtube.com" ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ?? "") : "";
    return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function renderBlock(block: Block, key: string): ReactNode {
  switch (block.kind) {
    case "h": { const Tag = `h${block.level}` as "h2" | "h3" | "h4"; return <Tag key={key}>{inline(block.text, key)}</Tag>; }
    case "p": return <p key={key}>{inline(block.text, key)}</p>;
    case "ul": return <ul key={key}>{block.items.map((item, i) => <li key={i}>{inline(item, `${key}-${i}`)}</li>)}</ul>;
    case "ol": return <ol key={key}>{block.items.map((item, i) => <li key={i}>{inline(item, `${key}-${i}`)}</li>)}</ol>;
    case "quote": return <blockquote key={key}>{inline(block.text, key)}</blockquote>;
    case "hr": return <hr key={key} />;
    case "video": return <div key={key} className="rich-video"><iframe src={`https://www.youtube-nocookie.com/embed/${block.id}`} title="Embedded video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>;
    case "img": {
      const src = safeHref(block.src);
      // eslint-disable-next-line @next/next/no-img-element -- CMS images come from arbitrary approved hosts.
      return src ? <figure key={key}><img src={src} alt={block.alt} loading="lazy" />{block.alt && <figcaption>{block.alt}</figcaption>}</figure> : null;
    }
  }
}

export function RichText({ source, className = "rich-text" }: { source: string | null | undefined; className?: string }) {
  const blocks = parseRichText(source);
  if (!blocks.length) return null;
  return <div className={className}>{blocks.map((block, i) => renderBlock(block, `b${i}`))}</div>;
}

// Splits content at "### Title" headings into cards, used by the card-style sections
// (academics, school life). Text before the first heading becomes the intro.
export function parseCards(source: string | null | undefined) {
  const cards: { title: string; body: string }[] = [];
  let intro = "";
  let current: { title: string; lines: string[] } | null = null;
  for (const line of (source ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^###\s+(.*)$/.exec(line.trim());
    if (heading) {
      if (current) cards.push({ title: current.title, body: current.lines.join("\n").trim() });
      current = { title: heading[1].trim(), lines: [] };
    } else if (current) current.lines.push(line);
    else intro += `${line}\n`;
  }
  if (current) cards.push({ title: current.title, body: current.lines.join("\n").trim() });
  return { intro: intro.trim(), cards };
}

export function plainText(source: string | null | undefined, max = 200) {
  const text = (source ?? "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#>*_`-]+/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
