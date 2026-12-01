import { markdownForPath } from "@/lib/markdown";

const headers = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
  // Never cached by the CDN, so a browser can't be handed Markdown meant for an agent.
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
};

/** Markdown versions of pages. proxy.ts routes `Accept: text/markdown` requests here. */
export async function GET(_request: Request, { params }: RouteContext<"/md/[[...path]]">) {
  const { path = [] } = await params;
  const markdown = await markdownForPath(`/${path.join("/")}/`);
  return markdown
    ? new Response(markdown, { headers })
    : new Response("# Not found\n\nThere is no page at this address.\n", { status: 404, headers });
}
