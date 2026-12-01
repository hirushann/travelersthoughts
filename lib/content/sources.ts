/**
 * External links in a post, used for its "Sources" list, BlogPosting `citation` and the
 * sources report (npm run sources-report). Pure functions, so scripts can use them too.
 */

export type SourceLink = { url: string; text: string; domain: string };
export type SourceKind = "official" | "government" | "reference" | "news" | "commercial";

const SOCIAL = [
  "facebook.com", "fb.com", "instagram.com", "twitter.com", "x.com", "tiktok.com", "youtube.com", "youtu.be",
  "pinterest.com", "pin.it", "linkedin.com", "threads.net", "reddit.com", "wa.me", "whatsapp.com", "t.me",
  // Directions, not evidence.
  "maps.google.com", "goo.gl", "maps.app.goo.gl",
];

// Booking and affiliate sites: links to buy something, not evidence for a claim.
const AFFILIATE = [
  "booking.com", "agoda.com", "expedia.com", "hotels.com", "airbnb.com", "getyourguide.com", "viator.com", "klook.com",
  "amazon.com", "amzn.to", "skyscanner.net", "skyscanner.com", "tripadvisor.com", "12go.asia", "12go.com", "hostelworld.com",
  "awin1.com", "prf.hn", "tp.media", "travelpayouts.com", "safetywing.com", "worldnomads.com", "airalo.com",
];

const AFFILIATE_PARAMS = /[?&](aid|affid|aff_id|affiliate|affiliate_id|partner_id|ref_id|tag)=/i;

/** Sri Lankan government and the state tourism board: what the sources report looks for. */
const OFFICIAL = [".gov.lk", "srilanka.travel"];
const REFERENCE = ["wikipedia.org", "wikidata.org", "wikivoyage.org", "unesco.org", "who.int", "britannica.com"];
const NEWS = [
  "adaderana.lk", "newsfirst.lk", "dailymirror.lk", "sundaytimes.lk", "newswire.lk", "hirunews.lk", "dailynews.lk",
  "island.lk", "economynext.com", "ft.lk", "colombotimes.net", "srilankamirror.com", "asianews.it", "bbc.com", "bbc.co.uk",
  "reuters.com", "apnews.com", "theguardian.com", "aljazeera.com", "cnn.com", "timeout.com",
  "freepressjournal.in", "dtnext.in", "outlookmoney.com", "thehindu.com", "hindustantimes.com",
];

const matches = (domain: string, list: string[]) => list.some((d) => (d.startsWith(".") ? domain.endsWith(d) : domain === d || domain.endsWith(`.${d}`)));

export function sourceKind(domain: string): SourceKind {
  if (matches(domain, OFFICIAL)) return "official";
  if (/\.gov(\.[a-z]{2})?$|(^|\.)gov\.[a-z]{2}$|\.gc\.ca$/.test(domain)) return "government";
  if (matches(domain, REFERENCE) || /\.edu(\.[a-z]{2})?$|\.ac\.[a-z]{2}$/.test(domain)) return "reference";
  if (matches(domain, NEWS)) return "news";
  return "commercial";
}

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&#x27;|&rsquo;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * External links in post HTML, first occurrence of each URL, skipping social media,
 * affiliate/booking links (and rel="sponsored") and the site's own domain.
 */
export function extractSources(html: string, siteUrl: string): SourceLink[] {
  const own = new URL(siteUrl).hostname.replace(/^www\./, "");
  const seen = new Set<string>();
  const links: SourceLink[] = [];
  for (const [, attrs, inner] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = decode(attrs.match(/\shref=["']([^"']+)["']/i)?.[1] ?? "");
    if (!/^https?:\/\//i.test(href) || /\srel=["'][^"']*sponsored/i.test(attrs) || AFFILIATE_PARAMS.test(href)) continue;
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    const domain = url.hostname.toLowerCase().replace(/^www\./, "");
    if (domain === own || domain.endsWith(`.${own}`) || matches(domain, SOCIAL) || matches(domain, AFFILIATE)) continue;
    if (/^google\.[a-z.]+$/.test(domain) && url.pathname.startsWith("/maps")) continue;
    url.hash = "";
    const key = url.href.replace(/\/$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({ url: url.href, text: decode(inner) || domain, domain });
  }
  return links;
}

/** True when the post already has its own "Sources" (or "References") heading. */
export const hasSourcesHeading = (html: string) =>
  /<h[2-4][^>]*>\s*(?:<[^>]+>\s*)*(sources|references)\s*(?:<\/[^>]+>\s*)*<\/h[2-4]>/i.test(html);
