/**
 * Writes a CSV of published posts × the external domains they cite, flagging posts that cite
 * a commercial site but no official Sri Lankan source (.gov.lk or srilanka.travel).
 *
 *   npm run sources-report                  → reports/sources-report.csv
 *   npm run sources-report -- path/to.csv   → that file
 */
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../lib/db/schema";
import { extractSources, sourceKind } from "../lib/content/sources";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://travelersthoughts.com").replace(/\/$/, "");
const out = path.resolve(process.argv[2] ?? "reports/sources-report.csv");

const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (see .env.example).");
  const pool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 2 });
  const db = drizzle(pool, { schema, mode: "default" });
  const posts = await db
    .select({ slug: schema.posts.slug, title: schema.posts.title, content: schema.posts.content })
    .from(schema.posts)
    .where(and(eq(schema.posts.type, "post"), eq(schema.posts.status, "published")))
    .orderBy(asc(schema.posts.slug));
  await pool.end();

  const rows = [["post_url", "post_title", "domain", "kind", "links_to_domain", "example_link", "post_flag"]];
  let flagged = 0;
  for (const post of posts) {
    const sources = extractSources(post.content, siteUrl);
    const byDomain = new Map<string, string[]>();
    for (const s of sources) byDomain.set(s.domain, [...(byDomain.get(s.domain) ?? []), s.url]);
    const kinds = [...byDomain.keys()].map(sourceKind);
    const flag =
      kinds.includes("commercial") && !kinds.includes("official")
        ? "commercial source, no official .gov.lk source"
        : byDomain.size === 0
          ? "no external sources"
          : "";
    if (flag.startsWith("commercial")) flagged++;
    const postUrl = `${siteUrl}/${post.slug}/`;
    if (!byDomain.size) rows.push([postUrl, post.title, "", "", "0", "", flag]);
    for (const [domain, urls] of byDomain) rows.push([postUrl, post.title, domain, sourceKind(domain), String(urls.length), urls[0], flag]);
  }

  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, rows.map((r) => r.map(cell).join(",")).join("\n") + "\n");
  console.log(`${posts.length} posts, ${rows.length - 1} rows, ${flagged} flagged → ${path.relative(process.cwd(), out)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
