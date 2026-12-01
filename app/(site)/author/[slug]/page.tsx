import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AuthorLinks, AuthorRole } from "@/components/author-details";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { PostCard } from "@/components/post-card";
import { getAuthorByPath, getAuthors, getPosts } from "@/lib/content";
import { clip, fitTitle, profilePageJsonLd } from "@/lib/seo";
import { assetUrl, authorPath, site } from "@/lib/site";

export const instant = false;

// Unknown authors wait for the full render so notFound() sends a real 404 (see [slug]/page.tsx).
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const slugs = (await getAuthors()).map((a) => ({ slug: authorPath(a.name).split("/")[2] }));
  // Cache Components refuses an empty list; this placeholder just renders the 404.
  return slugs.length ? slugs : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/author/[slug]">): Promise<Metadata> {
  const author = await getAuthorByPath((await params).slug);
  if (!author) return {};
  const path = authorPath(author.name);
  // The bio once there is one (clipped for search results), otherwise a full-length summary.
  const description = author.bio?.trim()
    ? clip(author.bio)
    : `Sri Lanka travel guides by ${author.name} for ${site.name}: itineraries, costs, trains, visas and where to go, researched and kept up to date.`;
  const images = author.avatarUrl ? [{ url: assetUrl(author.avatarUrl), alt: author.name }] : undefined;
  return {
    title: fitTitle(`${author.name}, Sri Lanka travel writer`),
    description,
    alternates: { canonical: path },
    openGraph: { type: "profile", url: path, title: author.name, description, images },
  };
}

export default async function AuthorPage({ params }: PageProps<"/author/[slug]">) {
  const author = await getAuthorByPath((await params).slug);
  if (!author) notFound();
  // shortcut: one page of up to 100 posts per author; paginate if an author passes that.
  const posts = await getPosts({ authorSlug: author.slug, limit: 100 });

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <JsonLd data={profilePageJsonLd(author)} />
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: author.name, path: authorPath(author.name) }]} />
      <header className="mt-8 flex max-w-3xl flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-center">
        {author.avatarUrl && (
          <Image src={author.avatarUrl} alt={author.name} width={112} height={112} className="size-28 shrink-0 rounded-full object-cover" />
        )}
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
            {posts.length} {posts.length === 1 ? "guide" : "guides"}
          </p>
          <h1 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{author.name}</h1>
          <AuthorRole author={author} className="mt-2 text-muted" />
          {author.bio && <p className="mt-4 text-lg leading-relaxed text-muted">{author.bio}</p>}
          <AuthorLinks author={author} className="mt-4" />
        </div>
      </header>

      <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, i) => (
          <PostCard key={post.slug} post={post} headingLevel="h2" priority={i < 3} />
        ))}
      </div>
    </div>
  );
}
