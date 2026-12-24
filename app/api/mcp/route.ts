import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { NextResponse } from "next/server";
import { isMcpEnabled } from "@/lib/mcp/config";
import { toSafeMcpError } from "@/lib/mcp/errors";
import { getMcpRateLimiter, getRateLimitClientKey } from "@/lib/mcp/rate-limit";
import {
  applyMcpCorsHeaders,
  buildMcpCorsHeaders,
  validateMcpOrigin,
} from "@/lib/mcp/security";
import { createNaijaLaunchesMcpServer } from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function forbiddenOriginResponse(): Response {
  return NextResponse.json(
    {
      ok: false,
      code: "FORBIDDEN",
      message: "Origin is not allowed to access the NaijaLaunches MCP endpoint.",
    },
    { status: 403, headers: { Vary: "Origin" } }
  );
}

function disabledResponse(corsOrigin: string | null): Response {
  return NextResponse.json(
    {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      message: "The NaijaLaunches MCP endpoint is currently disabled.",
    },
    { status: 503, headers: buildMcpCorsHeaders(corsOrigin) }
  );
}

function rateLimitedResponse(
  retryAfterSeconds: number,
  corsOrigin: string | null
): Response {
  return NextResponse.json(
    {
      ok: false,
      code: "RATE_LIMITED",
      message: "Too many requests. Please wait before trying again.",
    },
    {
      status: 429,
      headers: {
        ...buildMcpCorsHeaders(corsOrigin),
        "Retry-After": String(retryAfterSeconds),
      },
    }
  );
}

export async function OPTIONS(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }
  return new Response(null, {
    status: 204,
    headers: buildMcpCorsHeaders(originCheck.corsOrigin),
  });
}

export async function POST(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }

  if (!isMcpEnabled()) {
    return disabledResponse(originCheck.corsOrigin);
  }

  const clientKey = getRateLimitClientKey(request);
  const rateLimit = await getMcpRateLimiter().check(clientKey);
  if (!rateLimit.allowed) {
    return rateLimitedResponse(
      rateLimit.retryAfterSeconds,
      originCheck.corsOrigin
    );
  }

  const server = createNaijaLaunchesMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    return applyMcpCorsHeaders(response, originCheck.corsOrigin);
  } catch (error) {
    return NextResponse.json(toSafeMcpError(error), {
      status: 500,
      headers: buildMcpCorsHeaders(originCheck.corsOrigin),
    });
  } finally {
    await Promise.allSettled([transport.close(), server.close()]);
  }
}

export async function GET(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }

  if (!isMcpEnabled()) {
    return disabledResponse(originCheck.corsOrigin);
  }

  return NextResponse.json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Method not allowed in stateless Streamable HTTP mode. Use POST.",
      },
      id: null,
    },
    {
      status: 405,
      headers: {
        ...buildMcpCorsHeaders(originCheck.corsOrigin),
        Allow: "POST, OPTIONS",
      },
    }
  );
}

export async function DELETE(request: Request) {
  const originCheck = validateMcpOrigin(request);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }

  if (!isMcpEnabled()) {
    return disabledResponse(originCheck.corsOrigin);
  }

  return NextResponse.json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Session termination is not supported in stateless mode.",
      },
      id: null,
    },
    {
      status: 405,
      headers: {
        ...buildMcpCorsHeaders(originCheck.corsOrigin),
        Allow: "POST, OPTIONS",
      },
    }
  );
}
