export type TocItem = { id: string; text: string; level: 2 | 3 };
export type FaqItem = { question: string; answer: string };
/** Stored image sizes by URL path (/uploads/…), from the media library. */
export type ImageSizes = Record<string, [width: number, height: number]>;

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&[a-z#0-9]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };

/** Plain text as the browser shows it: tags removed, entities decoded, spaces collapsed. */
const stripTags = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
      e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m),
    )
    .replace(/\s+/g, " ")
    .trim();

/**
 * Gives every h2/h3 a stable id (for jump links and Google's "Jump to" sitelinks), sizes and
 * lazy-loads body images (all but the first) and returns the table of contents.
 */
export function prepareArticleHtml(html: string, imageSizes: ImageSizes = {}): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();

  const withIds = html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g, (match, level: string, attrs: string, inner: string) => {
    if (/\sid=/.test(attrs)) return match;
    const text = stripTags(inner);
    if (!text) return match;
    // Ids keep their original recipe (entities other than &amp; dropped) so existing #links still work.
    const idText = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
    let id = slugify(idText) || "section";
    for (let n = 2; used.has(id); n++) id = `${slugify(idText)}-${n}`;
    used.add(id);
    toc.push({ id, text, level: Number(level) as 2 | 3 });
    return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });

  let imageIndex = 0;
  const withImages = withIds.replace(/<img\b([^>]*?)\s*\/?>/g, (_, attrs: string) => {
    let extra = "";
    if (!/\swidth=/.test(attrs) && !/\sheight=/.test(attrs)) {
      const size = imageSize(attrs.match(/\ssrc="([^"]+)"/)?.[1], imageSizes);
      if (size) extra += ` width="${size[0]}" height="${size[1]}"`;
    }
    if (!/\sloading=/.test(attrs)) extra += imageIndex === 0 ? ' decoding="async"' : ' loading="lazy" decoding="async"';
    imageIndex++;
    return `<img${attrs}${extra}>`;
  });

  return { html: withImages, toc };
}

/**
 * Width and height reserve the image's space so the page doesn't jump as it loads.
 * shortcut: images outside the media library without a -WxH filename stay unsized; read the file if that becomes common.
 */
function imageSize(src: string | undefined, sizes: ImageSizes): [number, number] | null {
  if (!src) return null;
  let path = src.replace(/^https?:\/\/[^/]+/, "").split(/[?#]/)[0];
  try {
    path = decodeURI(path);
  } catch {}
  if (sizes[path]) return sizes[path];
  const m = path.match(/-(\d{2,5})x(\d{2,5})\.[a-z]+$/i);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/**
 * Q&A pairs from an "FAQ" / "Frequently asked questions…" section: each h3 after that h2 is
 * a question and the paragraphs until the next h3 or h2 are its answer. Empty below 2 pairs.
 */
export function extractFaq(html: string): FaqItem[] {
  const items: FaqItem[] = [];
  let inFaq = false;
  let current: { question: string; answer: string[] } | null = null;
  const flush = () => {
    if (current && current.answer.length) items.push({ question: current.question, answer: current.answer.join(" ") });
    current = null;
  };
  for (const [, tag, inner] of html.matchAll(/<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = stripTags(inner);
    const name = tag.toLowerCase();
    if (name === "h2") {
      flush();
      inFaq = /^faqs?$/i.test(text) || /^frequently asked questions/i.test(text);
    } else if (!inFaq) {
      continue;
    } else if (name === "h3") {
      flush();
      current = { question: text, answer: [] };
    } else if (current && text) {
      current.answer.push(text);
    }
  }
  flush();
  return items.length >= 2 ? items : [];
}

/** True when the article opens with the excerpt text (WordPress auto-excerpts do), so the dek would repeat it. */
export function opensWith(html: string, text: string) {
  const firstParagraph = html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1];
  if (!firstParagraph) return false;
  const norm = (s: string) => stripTags(s).replace(/\s+/g, " ").replace(/…$/, "").trim().slice(0, 80);
  return norm(firstParagraph) === norm(text);
}
