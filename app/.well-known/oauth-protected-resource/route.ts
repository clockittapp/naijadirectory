import { NextResponse } from "next/server";
import {
  getMcpResourceUrl,
  getSupabaseAuthIssuer,
  isMcpEnabled,
} from "@/lib/mcp/config";
import { SUPPORTED_OAUTH_SCOPES } from "@/lib/mcp/auth";
import { buildMcpCorsHeaders, validateMcpOrigin } from "@/lib/mcp/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", message: "Origin not allowed." },
      { status: 403, headers: { Vary: "Origin" } }
    );
  }

  return new Response(null, {
    status: 204,
    headers: buildMcpCorsHeaders(originCheck.corsOrigin),
  });
}

export async function GET(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", message: "Origin not allowed." },
      { status: 403, headers: { Vary: "Origin" } }
    );
  }

  const corsHeaders = buildMcpCorsHeaders(originCheck.corsOrigin);

  if (!isMcpEnabled()) {
    return NextResponse.json(
      {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        message: "The NaijaLaunches MCP endpoint is currently disabled.",
      },
      { status: 503, headers: corsHeaders }
    );
  }

  const issuer = getSupabaseAuthIssuer();
  if (!issuer) {
    return NextResponse.json(
      {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        message: "OAuth authorization server is not configured.",
      },
      { status: 503, headers: corsHeaders }
    );
  }

  return NextResponse.json(
    {
      resource: getMcpResourceUrl(),
      authorization_servers: [issuer],
      scopes_supported: [...SUPPORTED_OAUTH_SCOPES],
      bearer_methods_supported: ["header"],
      resource_documentation: getMcpResourceUrl().replace(/\/api\/mcp$/, "/about"),
    },
    {
      status: 200,
      headers: {
        ...corsHeaders,
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
