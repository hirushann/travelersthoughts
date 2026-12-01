import type { Metadata } from "next";
import type { Author, Category, Post, PostSummary } from "./content";
import type { FaqItem } from "./content/html";
import { placesFor, type Place } from "./places";
import { absoluteUrl, assetUrl, authorPath, categoryPath, postPath, site } from "./site";

export type Crumb = { name: string; path: string };

const ORG_ID = `${site.url}/#organization`;
const WEBSITE_ID = `${site.url}/#website`;
const PRINCIPLES = absoluteUrl(site.editorialPolicyPath);
const personId = (name: string) => `${absoluteUrl(authorPath(name))}#person`;

export const MAX_TITLE = 60;
const SUFFIX = ` | ${site.name}`;

/**
 * The first option that fits in MAX_TITLE characters with the " | Traveler's Thoughts"
 * suffix, else the first that fits on its own (no suffix), else the last option as is.
 */
export function fitTitle(...options: string[]): Metadata["title"] {
  const withSuffix = options.find((o) => o.length + SUFFIX.length <= MAX_TITLE);
  if (withSuffix) return withSuffix;
  return { absolute: options.find((o) => o.length <= MAX_TITLE) ?? options[options.length - 1] };
}

/** The site's own 1200×630 card (app/opengraph-image.tsx), for pages without a cover. */
export const DEFAULT_OG_IMAGE = { url: `${site.url}/opengraph-image`, width: 1200, height: 630, alt: site.name };

/** Shortens text to `max` characters at a word boundary, adding "…". */
export function clip(text: string, max = 160) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,;:.\s]+$/, "")}…`;
}

/** Empty strings and lists become undefined, so JSON.stringify leaves the field out. */
const text = (s: string | null | undefined) => s?.trim() || undefined;
const list = <T>(xs: T[]) => (xs.length ? xs : undefined);

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: site.name,
    url: absoluteUrl("/"),
    description: site.description,
    logo: { "@type": "ImageObject", url: `${site.url}/logo.png`, width: 512, height: 512 },
    sameAs: Object.values(site.social),
    founder: { "@id": personId(site.founderName) },
    email: site.contact.email,
    telephone: site.contact.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: site.contact.locality,
      addressRegion: site.contact.region,
      addressCountry: site.contact.country,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "editorial",
      email: site.contact.email,
      telephone: site.contact.phone,
      url: absoluteUrl(postPath(site.contactPageSlug)),
      availableLanguage: "English",
    },
    publishingPrinciples: PRINCIPLES,
    areaServed: "Sri Lanka",
    knowsAbout: ["Sri Lanka travel", "Sri Lanka itineraries", "Sri Lanka visas and costs"],
  };
}

function personJsonLd(author: Author) {
  return {
    "@type": "Person",
    "@id": personId(author.name),
    name: author.name,
    url: absoluteUrl(authorPath(author.name)),
    image: author.avatarUrl ? assetUrl(author.avatarUrl) : undefined,
    description: text(author.bio),
    jobTitle: text(author.role),
    homeLocation: text(author.basedIn) ? { "@type": "Place", name: text(author.basedIn) } : undefined,
    knowsAbout: list(author.topics),
    sameAs: list(author.socialLinks),
    worksFor: { "@id": ORG_ID },
  };
}

const placeJsonLd = (p: Place) => ({ "@type": "Place", name: p.name, sameAs: [p.wikipedia, p.wikidata] });

export function profilePageJsonLd(author: Author) {
  const url = absoluteUrl(authorPath(author.name));
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url,
    url,
    name: `${author.name} – ${site.name}`,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: personJsonLd(author),
  };
}

/** Only for 2+ questions; the text is exactly what the article shows. */
export function faqJsonLd(items: FaqItem[], pageUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: items.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer },
    })),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: site.name,
    alternateName: site.alternateName,
    url: absoluteUrl("/"),
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbJsonLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** `citations` are the post's external source URLs (see lib/content/sources.ts). */
export function articleJsonLd(post: Post, citations: string[] = []) {
  const url = absoluteUrl(postPath(post.slug));
  const places = placesFor(post.title, post.tags.map((t) => t.name));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    image: post.coverImage ? [assetUrl(post.coverImage)] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: post.author ? personJsonLd(post.author) : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
    articleSection: post.category?.name,
    keywords: post.tags.map((t) => t.name).join(", ") || undefined,
    about: placeJsonLd(places.about),
    mentions: list(places.mentions.map(placeJsonLd)),
    citation: list(citations),
    publishingPrinciples: PRINCIPLES,
    inLanguage: "en",
  };
}

/** The homepage as a collection whose main entity is the list of latest guides. */
export function homePageJsonLd(posts: PostSummary[]) {
  const { itemListElement } = itemListJsonLd(posts);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${absoluteUrl("/")}#webpage`,
    url: absoluteUrl("/"),
    name: `Sri Lanka Travel Guides & Itineraries – ${site.name}`,
    description: site.description,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en",
    mainEntity: { "@type": "ItemList", name: "Latest Sri Lanka travel guides", itemListElement },
  };
}

export function itemListJsonLd(posts: PostSummary[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: posts.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(postPath(p.slug)),
      name: p.title,
    })),
  };
}

export function postMetadata(post: Post): Metadata {
  const path = postPath(post.slug);
  const description = post.seoDescription ?? post.excerpt ?? site.description;
  const images = post.coverImage ? [{ url: assetUrl(post.coverImage), alt: post.coverAlt ?? post.title }] : [DEFAULT_OG_IMAGE];
  return {
    // An SEO title is used as written; otherwise the post title, with the brand suffix if it fits.
    title: post.seoTitle ? { absolute: post.seoTitle } : fitTitle(post.title),
    description,
    alternates: { canonical: path },
    authors: post.author ? [{ name: post.author.name }] : undefined,
    openGraph:
      post.type === "post"
        ? {
            type: "article",
            url: path,
            title: post.title,
            description,
            images,
            publishedTime: post.publishedAt,
            modifiedTime: post.updatedAt,
            section: post.category?.name,
            tags: post.tags.map((t) => t.name),
            authors: post.author ? [post.author.name] : undefined,
          }
        : { type: "website", url: path, title: post.title, description, images },
    twitter: { card: "summary_large_image", title: post.title, description, images: images.map((i) => i.url) },
  };
}

/**
 * "Sri Lanka {name} Guides", kept under 60 characters with the brand suffix: if the full
 * name is too long, drop a trailing "Travel", then fall back to the first word
 * ("Adventure & Unique Experiences" → "Sri Lanka Adventure Guides").
 */
export function categoryTitle(name: string) {
  const suffix = ` | ${site.name}`.length;
  const options = [name, name.replace(/\s+Travel$/i, ""), name.split(/\s+/)[0]].map((n) => `Sri Lanka ${n} Guides`);
  return options.find((t) => t.length + suffix < 60) ?? options[options.length - 1];
}

export function categoryMetadata(category: Category, page: number, coverImage?: string | null): Metadata {
  const path = categoryPath(category.slug, page);
  const base = categoryTitle(category.name);
  // Page 2+: drop " Guides" when needed to keep the page number ("Sri Lanka Travel Tips & Hacks – Page 2").
  const metaTitle = page > 1 ? fitTitle(`${base} – Page ${page}`, `${base.replace(/ Guides$/, "")} – Page ${page}`) : base;
  const title = page > 1 ? `${base} – Page ${page}` : base;
  const intro = category.description ?? `${category.name} articles from ${site.name}.`;
  // Each page needs its own description, or Google reports them as duplicates.
  const description = page > 1 ? `${intro} Page ${page}.` : intro;
  const images = coverImage ? [{ url: assetUrl(coverImage) }] : undefined;
  return {
    title: metaTitle,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images: images?.map((i) => i.url) },
  };
}
