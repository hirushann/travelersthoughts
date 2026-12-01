import { site } from "@/lib/site";

/**
 * Written by hand because Next's robots.ts can't output Content-Signal (contentsignals.org):
 * search engines and AI answers may use the guides; training AI models may not.
 */
export function GET() {
  const body = `User-Agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /api/
Disallow: /admin/

Host: ${site.url}
Sitemap: ${site.url}/sitemap.xml
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
