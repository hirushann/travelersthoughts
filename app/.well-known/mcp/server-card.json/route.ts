import { AGENT_TOOLS, MCP_SERVER_INFO } from "@/lib/agent-tools";
import { site } from "@/lib/site";

/** MCP Server Card (SEP-1649), describing the read-only server at /mcp. */
export function GET() {
  // With the trailing slash the site uses everywhere, so clients aren't redirected.
  const endpoint = `${site.url}/mcp/`;
  return Response.json({
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: "2025-11-25",
    // Top-level name and endpoint as well, for scanners that read the shorter card format.
    name: MCP_SERVER_INFO.name,
    endpoint,
    serverInfo: MCP_SERVER_INFO,
    description: "Read-only search and full text of Traveler's Thoughts' Sri Lanka travel guides.",
    iconUrl: `${site.url}/logo.png`,
    documentationUrl: `${site.url}/llms.txt`,
    transport: { type: "streamable-http", endpoint },
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false },
    tools: AGENT_TOOLS,
  });
}
