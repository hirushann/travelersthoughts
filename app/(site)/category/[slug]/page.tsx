import type { Metadata } from "next";
import { CategoryListing } from "@/components/category-listing";
import { getCategories, getCategory, getPosts } from "@/lib/content";
import { categoryMetadata } from "@/lib/seo";

// Navigation waits for the lookup rather than showing a skeleton. Known URLs are
// prerendered from generateStaticParams, so in practice this is instant.
export const instant = false;

// Unknown slugs wait for the full render instead of getting the App Shell first, so
// notFound() runs before streaming starts and the response is a real 404, not a 200.
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return {};
  const [newest] = await getPosts({ categorySlug: category.slug, limit: 1 });
  return categoryMetadata(category, 1, newest?.coverImage);
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  return <CategoryListing slug={(await params).slug} page={1} />;
}
