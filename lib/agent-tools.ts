/**
 * Read-only tools for AI agents, shared by the MCP endpoint (/mcp), its server card
 * (/.well-known/mcp/server-card.json) and the in-browser WebMCP registration.
 * Plain data, so client components can import it.
 */
export const AGENT_TOOLS = [
  {
    name: "search_guides",
    title: "Search Sri Lanka travel guides",
    description:
      "Search Traveler's Thoughts' Sri Lanka travel guides by topic or place (for example 'Kandy to Ella train', 'ETA visa', 'Yala safari'). Returns matching guides with their title, URL, summary and last update date.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to look for, in a few words." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Most results to return (default 5)." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_guide",
    title: "Read a travel guide",
    description:
      "Get the full text of one Traveler's Thoughts guide as Markdown, with its author, update date and sources. Pass the guide's URL or its slug (the part after the domain).",
    inputSchema: {
      type: "object",
      properties: { url: { type: "string", description: "The guide's URL, e.g. https://travelersthoughts.com/kandy-to-ella-train/, or its slug." } },
      required: ["url"],
    },
  },
] as const;

export const MCP_SERVER_INFO = { name: "travelersthoughts", title: "Traveler's Thoughts Sri Lanka guides", version: "1.0.0" };
