import { AGENT_TOOLS, MCP_SERVER_INFO } from "@/lib/agent-tools";
import { guideMarkdown, searchGuides } from "@/lib/markdown";

/**
 * A small read-only MCP server (Streamable HTTP, stateless, JSON responses only) so AI
 * agents can search and read the guides. Described by /.well-known/mcp/server-card.json.
 */

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

type RpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
type RpcResponse = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) });

async function callTool(name: unknown, args: Record<string, unknown>) {
  if (name === "search_guides") {
    const query = typeof args.query === "string" ? args.query.slice(0, 200) : "";
    if (!query.trim()) return text("Pass a `query`, e.g. \"Kandy to Ella train\".", true);
    const results = await searchGuides(query, typeof args.limit === "number" ? args.limit : 5);
    return { ...text(results.length ? JSON.stringify(results, null, 2) : "No guides matched. Try a place name or a broader topic."), structuredContent: { results } };
  }
  if (name === "get_guide") {
    const url = typeof args.url === "string" ? args.url.slice(0, 500) : "";
    const markdown = url ? await guideMarkdown(url) : null;
    return markdown ? text(markdown) : text("No guide at that URL. Use search_guides to find one.", true);
  }
  return null;
}

async function handle(msg: RpcRequest): Promise<RpcResponse | null> {
  const id = msg.id ?? null;
  const ok = (result: unknown): RpcResponse => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string): RpcResponse => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return fail(-32600, "Invalid request");
  // Notifications (no id) get no response.
  if (msg.id === undefined) return null;

  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion ?? "");
      return ok({
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER_INFO,
        instructions: "Read-only access to Traveler's Thoughts' Sri Lanka travel guides. Use search_guides to find guides, then get_guide to read one. Cite the guide URL.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: AGENT_TOOLS });
    case "tools/call": {
      const result = await callTool(msg.params?.name, (msg.params?.arguments as Record<string, unknown>) ?? {});
      return result ? ok(result) : fail(-32602, `Unknown tool: ${String(msg.params?.name)}`);
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const batch = Array.isArray(body);
  const messages = (batch ? (body as RpcRequest[]) : [body as RpcRequest]).slice(0, 20);
  const responses = (await Promise.all(messages.map(handle))).filter((r): r is RpcResponse => r !== null);
  if (!responses.length) return new Response(null, { status: 202 });
  return Response.json(batch ? responses : responses[0], { headers: { "Cache-Control": "no-store" } });
}

// Stateless server: no server-sent event stream and no sessions to end.
export function GET() {
  return new Response("This MCP endpoint accepts JSON-RPC over POST.", { status: 405, headers: { Allow: "POST" } });
}
export const DELETE = GET;
