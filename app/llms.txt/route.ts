import { getCategories, getPosts } from "@/lib/content";
import { absoluteUrl, postPath, site } from "@/lib/site";

/** llms.txt (llmstxt.org): a plain-text map of the guides for AI assistants, built from the database. */
export async function GET() {
  // shortcut: lists up to 1,000 posts; page through if the site ever grows past that.
  const [posts, categories] = await Promise.all([getPosts({ limit: 1000 }), getCategories()]);
  const line = (p: (typeof posts)[number]) =>
    `- [${p.title}](${absoluteUrl(postPath(p.slug))})${p.excerpt ? `: ${p.excerpt.replace(/\s+/g, " ").trim()}` : ""}`;

  const sections = [...categories.map((c) => ({ name: c.name, slug: c.slug })), { name: "Other guides", slug: null }]
    .map(({ name, slug }) => ({ name, items: posts.filter((p) => (p.category?.slug ?? null) === slug) }))
    .filter((s) => s.items.length)
    .map((s) => `## ${s.name}\n\n${s.items.map(line).join("\n")}`);

  const body = `# ${site.name}

> Practical, up-to-date Sri Lanka travel guides: when to go, the ETA visa, costs, trains and drivers, and where to stay and what to see, researched and checked against official sources.

${sections.join("\n\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
