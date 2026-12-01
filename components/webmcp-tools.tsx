"use client";

import { useEffect } from "react";
import { AGENT_TOOLS } from "@/lib/agent-tools";

type ToolResult = { content: { type: string; text: string }[]; isError?: boolean };
type ModelContext = {
  registerTool(tool: (typeof AGENT_TOOLS)[number] & { execute(input: Record<string, unknown>): Promise<ToolResult> }): unknown;
  unregisterTool?(name: string): void;
};

/**
 * Registers the read-only guide tools with in-browser agents (WebMCP), where the browser
 * supports navigator.modelContext. Each call goes through the same /mcp endpoint.
 */
export function WebMcpTools() {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;
    const handles = AGENT_TOOLS.map((tool) => {
      try {
        return mc.registerTool({
          ...tool,
          async execute(input) {
            const res = await fetch("/mcp/", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool.name, arguments: input } }),
            });
            const body = await res.json();
            return body.result ?? { content: [{ type: "text", text: body.error?.message ?? "The request failed." }], isError: true };
          },
        });
      } catch {
        return null; // Already registered, e.g. after a client-side navigation.
      }
    });
    return () => {
      AGENT_TOOLS.forEach((tool, i) => {
        const h = handles[i] as { unregister?: () => void } | null;
        if (h?.unregister) h.unregister();
        else mc.unregisterTool?.(tool.name);
      });
    };
  }, []);
  return null;
}
