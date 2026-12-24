import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthenticatedFounderContext } from "@/lib/mcp/auth";
import { registerPublicTools } from "@/lib/mcp/tools/public";
import { registerSubmissionTools } from "@/lib/mcp/tools/submissions";

export const MCP_SERVER_NAME = "naijalaunches";
export const MCP_SERVER_VERSION = "1.0.0";

export interface CreateMcpServerOptions {
  publicClient?: SupabaseClient | null;
  founderContext?: AuthenticatedFounderContext | null;
  clientIpKey?: string;
}

/**
 * Creates a fresh stateless MCP server instance with Stage B public
 * read-only tools and Stage D founder submission tools registered.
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

  registerSubmissionTools(server, {
    publicClient: options?.publicClient,
    founderContext: options?.founderContext,
    clientIpKey: options?.clientIpKey,
  });

  return server;
}
