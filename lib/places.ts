/**
 * Sri Lankan places the guides cover, for BlogPosting `about` / `mentions`. Each Wikidata ID
 * was looked up from its Wikipedia article (and checked back) on 1 Dec 2026, not guessed.
 * `aliases` are matched as whole words, case-insensitively, against post titles and tags.
 */

export type Place = { name: string; wikipedia: string; wikidata: string; aliases: string[] };

const place = (name: string, article: string, qid: string, aliases: string[] = []): Place => ({
  name,
  wikipedia: `https://en.wikipedia.org/wiki/${article.replace(/ /g, "_")}`,
  wikidata: `https://www.wikidata.org/wiki/${qid}`,
  aliases: [name, ...aliases],
});

export const SRI_LANKA = place("Sri Lanka", "Sri Lanka", "Q854", ["Sri Lankan"]);

export const PLACES: Place[] = [
  SRI_LANKA,
  place("Colombo", "Colombo", "Q35381"),
  place("Kandy", "Kandy", "Q203197"),
  place("Ella", "Ella, Sri Lanka", "Q14214903"),
  place("Nuwara Eliya", "Nuwara Eliya", "Q1340579"),
  place("Horton Plains National Park", "Horton Plains National Park", "Q1630245", ["Horton Plains"]),
  place("Sigiriya", "Sigiriya", "Q272153"),
  place("Dambulla", "Dambulla", "Q377343"),
  place("Anuradhapura", "Anuradhapura", "Q5724"),
  place("Polonnaruwa", "Polonnaruwa", "Q394443"),
  place("Galle Fort", "Galle Fort", "Q2507050"),
  place("Mirissa", "Mirissa", "Q1345652"),
  place("Unawatuna", "Unawatuna", "Q651301"),
  place("Arugam Bay", "Arugam Bay", "Q4802027", ["Arugam"]),
  place("Trincomalee", "Trincomalee", "Q323873", ["Trinco"]),
  place("Yala National Park", "Yala National Park", "Q1530863", ["Yala"]),
  place("Udawalawe National Park", "Udawalawe National Park", "Q131875", ["Udawalawe", "Uda Walawe"]),
  place("Wilpattu National Park", "Wilpattu National Park", "Q3524793", ["Wilpattu"]),
  place("Adam's Peak", "Adam's Peak", "Q60789", ["Adams Peak", "Sri Pada", "Sri Paada"]),
  place("Jaffna", "Jaffna", "Q215277"),
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]?");

/** Earliest position of any alias in the text, or -1. */
function position(p: Place, text: string) {
  const hits = p.aliases.map((a) => text.search(new RegExp(`(^|[^\\p{L}])${escape(a)}(?![\\p{L}])`, "iu"))).filter((i) => i >= 0);
  return hits.length ? Math.min(...hits) : -1;
}

/**
 * The main place (first one named in the title, else in the tags) and the others mentioned.
 * Sri Lanka is the main place only when nothing more specific matches, and otherwise
 * always one of the mentions.
 */
export function placesFor(title: string, tags: string[]): { about: Place; mentions: Place[] } {
  const specific = PLACES.filter((p) => p !== SRI_LANKA);
  const inTitle = specific.map((p) => ({ p, at: position(p, title) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.p);
  const inTags = specific.filter((p) => !inTitle.includes(p) && tags.some((t) => position(p, t) >= 0));
  const found = [...inTitle, ...inTags];
  if (!found.length) return { about: SRI_LANKA, mentions: [] };
  return { about: found[0], mentions: [...found.slice(1), SRI_LANKA] };
}
