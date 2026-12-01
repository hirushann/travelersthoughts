import { siteMarkdown } from "@/lib/markdown";

/** llms.txt (llmstxt.org): a plain-text map of the guides for AI assistants, built from the database. */
export async function GET() {
  return new Response(await siteMarkdown(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
