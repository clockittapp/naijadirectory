import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { registerPublicTools } from "@/lib/mcp/tools/public";

export const MCP_SERVER_NAME = "naijalaunches";
export const MCP_SERVER_VERSION = "1.0.0";

export interface CreateMcpServerOptions {
  publicClient?: SupabaseClient | null;
}

/**
 * Creates a fresh stateless MCP server instance with Stage B public
 * read-only tools registered.
 */
export function createNaijaLaunchesMcpServer(
  options?: CreateMcpServerOptions
): McpServer {
  const server = new McpServer({
    name: MCP_SERVER_NAME,
    version: MCP_SERVER_VERSION,
  });

  registerPublicTools(server, {
    publicClient: options?.publicClient,
  });

  return server;
}
