import "server-only";
import { and, asc, count, desc, eq, inArray, isNotNull, notInArray, type SQL } from "drizzle-orm";
import { db } from "../db/client";
import { authors, categories, media, postCategories, posts, postTags, redirects, tags } from "../db/schema";
import type { ImageSizes } from "./html";
import type { ContentSource } from "./source";
import type { Author, Category, PostSummary } from "./types";

const iso = (d: Date | null) => (d ?? new Date(0)).toISOString();

const summaryColumns = {
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  coverImage: posts.coverImage,
  coverAlt: posts.coverAlt,
  readingMinutes: posts.readingMinutes,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
  category: {
    slug: categories.slug,
    name: categories.name,
    description: categories.description,
    sortOrder: categories.sortOrder,
  },
  author: authorColumns(),
};

function authorColumns() {
  return {
    slug: authors.slug,
    name: authors.name,
    bio: authors.bio,
    avatarUrl: authors.avatarUrl,
    role: authors.role,
    basedIn: authors.basedIn,
    topics: authors.topics,
    socialLinks: authors.socialLinks,
  };
}

type AuthorRow = Omit<Author, "topics" | "socialLinks"> & { topics: string | null; socialLinks: string | null };

/** Topics are stored comma-separated and social links one per line; only http(s) links are kept. */
export const toAuthor = (r: AuthorRow): Author => ({
  ...r,
  topics: (r.topics ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  socialLinks: (r.socialLinks ?? "").split(/\r?\n/).map((s) => s.trim()).filter((s) => /^https?:\/\/\S+$/i.test(s)),
});

type SummaryRow = {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  coverAlt: string | null;
  readingMinutes: number;
  publishedAt: Date | null;
  updatedAt: Date;
  category: Category | null;
  author: AuthorRow | null;
};

const toSummary = (r: SummaryRow): PostSummary => ({
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  coverImage: r.coverImage,
  coverAlt: r.coverAlt,
  readingMinutes: r.readingMinutes,
  publishedAt: iso(r.publishedAt),
  updatedAt: iso(r.updatedAt),
  category: r.category,
  author: r.author && toAuthor(r.author),
});

const published = (type: "post" | "page") => and(eq(posts.type, type), eq(posts.status, "published"));

function inCategory(categorySlug: string): SQL {
  return inArray(
    posts.id,
    db
      .select({ id: postCategories.postId })
      .from(postCategories)
      .innerJoin(categories, eq(categories.id, postCategories.categoryId))
      .where(eq(categories.slug, categorySlug)),
  );
}

export const mysqlSource: ContentSource = {
  async categories() {
    return db
      .select({ slug: categories.slug, name: categories.name, description: categories.description, sortOrder: categories.sortOrder })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  },

  async imageSizes() {
    const rows = await db
      .select({ path: media.path, width: media.width, height: media.height })
      .from(media)
      .where(and(isNotNull(media.width), isNotNull(media.height)));
    const sizes: ImageSizes = {};
    for (const r of rows) sizes[`/uploads/${r.path}`] = [r.width!, r.height!];
    return sizes;
  },

  async authors() {
    const rows = await db
      .select(authorColumns())
      .from(authors)
      .where(inArray(authors.id, db.select({ id: posts.authorId }).from(posts).where(published("post"))))
      .orderBy(asc(authors.name));
    return rows.map(toAuthor);
  },

  async posts({ categorySlug, authorSlug, limit, offset = 0, excludeSlugs = [] }) {
    const rows = await db
      .select(summaryColumns)
      .from(posts)
      .leftJoin(categories, eq(categories.id, posts.primaryCategoryId))
      .leftJoin(authors, eq(authors.id, posts.authorId))
      .where(
        and(
          published("post"),
          categorySlug ? inCategory(categorySlug) : undefined,
          authorSlug ? eq(authors.slug, authorSlug) : undefined,
          excludeSlugs.length ? notInArray(posts.slug, excludeSlugs) : undefined,
        ),
      )
      .orderBy(desc(posts.publishedAt))
      .limit(limit)
      .offset(offset);
    return rows.map(toSummary);
  },

  async countPosts(categorySlug) {
    const [row] = await db
      .select({ n: count() })
      .from(posts)
      .where(and(published("post"), categorySlug ? inCategory(categorySlug) : undefined));
    return row.n;
  },

  async postBySlug(slug) {
    const [row] = await db
      .select({ ...summaryColumns, id: posts.id, type: posts.type, content: posts.content, seoTitle: posts.seoTitle, seoDescription: posts.seoDescription, status: posts.status })
      .from(posts)
      .leftJoin(categories, eq(categories.id, posts.primaryCategoryId))
      .leftJoin(authors, eq(authors.id, posts.authorId))
      .where(eq(posts.slug, slug))
      .limit(1);
    if (!row || row.status !== "published") return null;

    const [postCats, postTagRows] = await Promise.all([
      db
        .select({ slug: categories.slug, name: categories.name, description: categories.description, sortOrder: categories.sortOrder })
        .from(postCategories)
        .innerJoin(categories, eq(categories.id, postCategories.categoryId))
        .where(eq(postCategories.postId, row.id)),
      db
        .select({ slug: tags.slug, name: tags.name })
        .from(postTags)
        .innerJoin(tags, eq(tags.id, postTags.tagId))
        .where(eq(postTags.postId, row.id)),
    ]);

    return {
      ...toSummary(row),
      type: row.type,
      content: row.content,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      categories: postCats,
      tags: postTagRows,
    };
  },

  async routes() {
    const rows = await db
      .select({ slug: posts.slug, type: posts.type, updatedAt: posts.updatedAt })
      .from(posts)
      .where(eq(posts.status, "published"))
      .orderBy(desc(posts.publishedAt));
    return rows.map((r) => ({ ...r, updatedAt: iso(r.updatedAt) }));
  },

  async redirectFor(path) {
    const [row] = await db.select({ toPath: redirects.toPath }).from(redirects).where(eq(redirects.fromPath, path)).limit(1);
    return row?.toPath ?? null;
  },
};
