import type { Metadata } from "next";
import type { Author, Category, Post, PostSummary } from "./content";
import type { FaqItem } from "./content/html";
import { absoluteUrl, assetUrl, authorPath, categoryPath, postPath, site } from "./site";

export type Crumb = { name: string; path: string };

const ORG_ID = `${site.url}/#organization`;
const WEBSITE_ID = `${site.url}/#website`;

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
    areaServed: "Sri Lanka",
    knowsAbout: ["Sri Lanka travel", "Sri Lanka itineraries", "Sri Lanka visas and costs"],
  };
}

function personJsonLd(author: Author) {
  return {
    "@type": "Person",
    "@id": `${absoluteUrl(authorPath(author.name))}#person`,
    name: author.name,
    url: absoluteUrl(authorPath(author.name)),
    image: author.avatarUrl ? assetUrl(author.avatarUrl) : undefined,
    description: author.bio ?? undefined,
    worksFor: { "@id": ORG_ID },
  };
}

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

export function articleJsonLd(post: Post) {
  const url = absoluteUrl(postPath(post.slug));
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
    inLanguage: "en",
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
  const images = post.coverImage ? [{ url: post.coverImage, alt: post.coverAlt ?? post.title }] : undefined;
  return {
    // `absolute` because most titles already carry the year/keywords; the brand suffix would truncate them.
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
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
    twitter: { card: "summary_large_image", title: post.title, description, images: images?.map((i) => i.url) },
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
  const title = page > 1 ? `${base} – Page ${page}` : base;
  const intro = category.description ?? `${category.name} articles from ${site.name}.`;
  // Each page needs its own description, or Google reports them as duplicates.
  const description = page > 1 ? `${intro} Page ${page}.` : intro;
  const images = coverImage ? [{ url: assetUrl(coverImage) }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images: images?.map((i) => i.url) },
  };
}
