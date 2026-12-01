import "server-only";
import { NodeHtmlMarkdown } from "node-html-markdown";
import { getAuthors, getCategories, getCategory, getPost, getPosts, type Post, type PostSummary } from "./content";
import { extractSources, hasSourcesHeading } from "./content/sources";
import { absoluteUrl, authorPath, categoryPath, formatDate, postPath, site } from "./site";

/**
 * Markdown versions of the site for AI agents: served for `Accept: text/markdown`
 * (see proxy.ts), as /llms.txt, and by the read-only MCP tools at /mcp.
 */

const nhm = new NodeHtmlMarkdown({ bulletMarker: "-", keepDataImages: false });

/** Post HTML → Markdown, with site-relative links and images made absolute. */
export const htmlToMarkdown = (html: string) =>
  nhm.translate(html.replace(/(href|src)="\//g, `$1="${site.url}/`)).trim();

const line = (p: PostSummary) =>
  `- [${p.title}](${absoluteUrl(postPath(p.slug))})${p.excerpt ? `: ${p.excerpt.replace(/\s+/g, " ").trim()}` : ""}`;

/** The whole site as one Markdown map; also /llms.txt. */
export async function siteMarkdown() {
  // shortcut: lists up to 1,000 posts; page through if the site ever grows past that.
  const [posts, categories, authors] = await Promise.all([getPosts({ limit: 1000 }), getCategories(), getAuthors()]);
  const sections = [...categories.map((c) => ({ name: c.name, slug: c.slug })), { name: "Other guides", slug: null }]
    .map(({ name, slug }) => ({ name, items: posts.filter((p) => (p.category?.slug ?? null) === slug) }))
    .filter((s) => s.items.length)
    .map((s) => `## ${s.name}\n\n${s.items.map(line).join("\n")}`);

  return `# ${site.name}

> Practical, up-to-date Sri Lanka travel guides: when to go, the ETA visa, costs, trains and drivers, and where to stay and what to see, researched and checked against official sources.

## About

${site.name} is an independent travel site run from Sri Lanka by ${site.founderName}. Guides are researched, checked against official sources such as the Department of Immigration and Emigration and Sri Lanka Railways, and updated when things change.

- [How we research our guides](${absoluteUrl(site.editorialPolicyPath)})
- [Contact](${absoluteUrl(postPath(site.contactPageSlug))}): ${site.contact.email}, ${site.contact.phone}
${authors.map((a) => `- [${a.name}${a.role ? `, ${a.role}` : ""}](${absoluteUrl(authorPath(a.name))})`).join("\n")}

${sections.join("\n\n")}
`;
}

/** A post or page as Markdown, with its byline, dates and sources. */
export function postMarkdown(post: Post) {
  const updated = post.updatedAt.slice(0, 10) > post.publishedAt.slice(0, 10);
  const meta = [
    post.author && `By ${post.author.name}${post.author.role ? `, ${post.author.role}` : ""}`,
    updated ? `Updated ${formatDate(post.updatedAt)}` : `Published ${formatDate(post.publishedAt)}`,
    post.category?.name,
  ].filter(Boolean);
  const sources = hasSourcesHeading(post.content) ? [] : extractSources(post.content, site.url);
  return `# ${post.title}

${post.type === "post" ? `${meta.join(" · ")}\n\nURL: ${absoluteUrl(postPath(post.slug))}\n\n` : ""}${post.excerpt && post.type === "post" ? `> ${post.excerpt.replace(/\s+/g, " ").trim()}\n\n` : ""}${htmlToMarkdown(post.content)}
${sources.length ? `\n## Sources\n\n${sources.map((s) => `- [${s.text}](${s.url}) (${s.domain})`).join("\n")}\n` : ""}`;
}

/** Markdown for a site path ("/", "/{slug}/", "/category/{slug}/"), or null when there is none. */
export async function markdownForPath(pathname: string): Promise<string | null> {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return siteMarkdown();
  if (parts.length === 1) {
    const post = await getPost(parts[0]);
    return post ? postMarkdown(post) : null;
  }
  if (parts.length === 2 && parts[0] === "category") {
    const category = await getCategory(parts[1]);
    if (!category) return null;
    const posts = await getPosts({ categorySlug: category.slug, limit: 1000 });
    return `# ${category.name}\n\n${category.description ? `${category.description}\n\n` : ""}URL: ${absoluteUrl(categoryPath(category.slug))}\n\n${posts.map(line).join("\n")}\n`;
  }
  return null;
}

export type GuideMatch = { title: string; url: string; summary: string | null; category: string | null; updated: string };

/**
 * Simple keyword search over published guides: title matches count most, then category
 * and summary. shortcut: scores in memory over all posts; fine for hundreds of guides.
 */
export async function searchGuides(query: string, limit = 5): Promise<GuideMatch[]> {
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  if (!terms.length) return [];
  const posts = await getPosts({ limit: 1000 });
  return posts
    .map((p) => {
      const title = p.title.toLowerCase();
      const rest = `${p.category?.name ?? ""} ${p.excerpt ?? ""}`.toLowerCase();
      const score = terms.reduce((s, t) => s + (title.includes(t) ? 3 : 0) + (rest.includes(t) ? 1 : 0), 0);
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.updatedAt.localeCompare(a.p.updatedAt))
    .slice(0, Math.min(Math.max(limit, 1), 20))
    .map(({ p }) => ({
      title: p.title,
      url: absoluteUrl(postPath(p.slug)),
      summary: p.excerpt,
      category: p.category?.name ?? null,
      updated: p.updatedAt.slice(0, 10),
    }));
}

/** A guide by URL or slug, as Markdown; null when it doesn't exist. */
export async function guideMarkdown(urlOrSlug: string) {
  let path = urlOrSlug.trim();
  try {
    path = new URL(path, site.url).pathname;
  } catch {}
  const slug = path.split("/").filter(Boolean)[0];
  const post = slug ? await getPost(slug) : null;
  return post ? postMarkdown(post) : null;
}
