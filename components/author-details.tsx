import type { Author } from "@/lib/content";

const NETWORKS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)(x|twitter)\.com$/, "X"],
  [/(^|\.)facebook\.com$/, "Facebook"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)youtube\.com$/, "YouTube"],
  [/(^|\.)pinterest\.[a-z.]+$/, "Pinterest"],
  [/(^|\.)threads\.net$/, "Threads"],
];

function linkLabel(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return NETWORKS.find(([re]) => re.test(host))?.[1] ?? host;
}

/** "Founder and editor · Based in Colombo, Sri Lanka", or nothing when both are empty. */
export function AuthorRole({ author, className = "" }: { author: Author; className?: string }) {
  const parts = [author.role, author.basedIn && `Based in ${author.basedIn}`].filter(Boolean);
  return parts.length ? <p className={className}>{parts.join(" · ")}</p> : null;
}

export function AuthorLinks({ author, className = "" }: { author: Author; className?: string }) {
  if (!author.socialLinks.length) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label={`${author.name} elsewhere`}>
      {author.socialLinks.map((url) => (
        <li key={url}>
          <a href={url} rel="me noopener" target="_blank" className="inline-block rounded-full border border-line px-3 py-1 text-xs hover:border-ink">
            {linkLabel(url)}
          </a>
        </li>
      ))}
    </ul>
  );
}
