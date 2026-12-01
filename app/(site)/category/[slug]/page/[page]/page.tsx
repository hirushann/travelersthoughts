import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { CategoryListing } from "@/components/category-listing";
import { countPosts, getCategories, getCategory, getPosts, POSTS_PER_PAGE } from "@/lib/content";
import { categoryMetadata } from "@/lib/seo";
import { categoryPath } from "@/lib/site";

// Navigation waits for the lookup rather than showing a skeleton. Known URLs are
// prerendered from generateStaticParams, so in practice this is instant.
export const instant = false;

// Unknown slugs wait for the full render instead of getting the App Shell first, so
// notFound() runs before streaming starts and the response is a real 404, not a 200.
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const categories = await getCategories();
  const params = await Promise.all(
    categories.map(async (c) => {
      const pages = Math.ceil((await countPosts(c.slug)) / POSTS_PER_PAGE);
      return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({ slug: c.slug, page: String(i + 2) }));
    }),
  );
  // Cache Components refuses an empty list, which happens when no category has a second
  // page yet. This placeholder just renders the 404 for an out-of-range page.
  const all = params.flat();
  return all.length ? all : [{ slug: categories[0]?.slug ?? "none", page: "2" }];
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]/page/[page]">): Promise<Metadata> {
  const { slug, page } = await params;
  const category = await getCategory(slug);
  if (!category) return {};
  const [newest] = await getPosts({ categorySlug: category.slug, limit: 1 });
  return categoryMetadata(category, Number(page), newest?.coverImage);
}

export default async function CategoryPagedPage({ params }: PageProps<"/category/[slug]/page/[page]">) {
  const { slug, page } = await params;
  if (page === "1") permanentRedirect(categoryPath(slug));
  return <CategoryListing slug={slug} page={Number(page)} />;
}
