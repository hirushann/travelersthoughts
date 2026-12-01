export const site = {
  name: "Traveler's Thoughts",
  alternateName: "Travelers Thoughts",
  // Organization `founder` points at this author's page (see authorPath).
  founderName: "Hirushan Perera",
  // A CMS page; create it in the admin (Pages) with this URL.
  editorialPolicyPath: "/editorial-policy/",
  shortName: "Traveler's Thoughts",
  tagline: "Travel stories, itineraries and honest tips",
  description:
    "Plan a trip to Sri Lanka with up-to-date guides: when to go, the ETA visa, costs, trains and drivers, and the best places from Kandy and Ella to the beaches.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://travelersthoughts.com").replace(/\/$/, ""),
  locale: "en_US",
  // The page that shows the contact form under its content.
  contactPageSlug: "contact-travel-blog",
  contact: {
    email: "hirushan.perera2000@gmail.com",
    /** E.164, for tel: links and schema; `phoneDisplay` is how it reads on the page. */
    phone: "+94701260560",
    phoneDisplay: "070 126 0560",
    locality: "Kadawatha",
    region: "Western Province",
    country: "LK",
  },
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61574573740285",
    instagram: "https://www.instagram.com/travelers_thoughts_/",
    tiktok: "https://www.tiktok.com/@travelers.thoughts",
    x: "https://x.com/travelerthghtsx",
    pinterest: "https://www.pinterest.com/travelersthoughtsblog/",
  },
} as const;

/** Absolute URL with the trailing slash the site has always used. */
export function absoluteUrl(pathname = "/") {
  const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return `${site.url}${withSlash}`;
}

/** Absolute URL for a file such as an upload; unlike absoluteUrl, no trailing slash is added. */
export const assetUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`);

export const postPath = (slug: string) => `/${slug}/`;

/**
 * Built from the display name ("Piyumi Hamer" → /author/piyumi-hamer/) because the stored
 * author slugs are old WordPress usernames. Renaming an author changes this URL.
 */
export const authorPath = (name: string) =>
  `/author/${name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}/`;
export const categoryPath = (slug: string, page = 1) => (page > 1 ? `/category/${slug}/page/${page}/` : `/category/${slug}/`);

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
