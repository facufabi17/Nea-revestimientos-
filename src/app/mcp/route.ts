import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import {
  buildMcpCorsHeaders,
  buildUnauthorizedMcpResponse,
  getMcpResourceUrl,
  getOAuthConfig,
  getPublicOrigin,
  verifyAccessToken,
} from "@/lib/mcp/oauth";
import { createTangoFacturaMcpServer } from "@/lib/tfactura/tools";

// Endpoint principal del servidor MCP remoto de Tango Factura Online (/mcp).
// Usa Streamable HTTP en modo stateless (sessionIdGenerator: undefined) creando
// una instancia fresca de McpServer + transporte en cada request para Vercel Serverless.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Valida el encabezado Authorization: Bearer <token> contra JWT HS256 y audiencia /mcp
async function autenticarBearer(
  request: Request
): Promise<{ authInfo?: AuthInfo; errorResponse?: Response }> {
  const origin = getPublicOrigin(request);
  const config = getOAuthConfig();

  if (!config.jwtSecret) {
    return {
      errorResponse: Response.json(
        {
          jsonrpc: "2.0",
          error: {
            code: -32000,
            message:
              "Servidor MCP sin configurar: falta MCP_OAUTH_JWT_SECRET.",
          },
          id: null,
        },
        {
          status: 500,
          headers: buildMcpCorsHeaders(),
        }
      ),
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return {
      errorResponse: buildUnauthorizedMcpResponse(origin),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      errorResponse: buildUnauthorizedMcpResponse(origin),
    };
  }

  const resourceUrl = getMcpResourceUrl(origin);
  const verified = await verifyAccessToken(
    token,
    config.jwtSecret,
    origin,
    resourceUrl
  );

  if (!verified) {
    return {
      errorResponse: buildUnauthorizedMcpResponse(
        origin,
        "El token Bearer es inválido, expiró o no corresponde a este recurso."
      ),
    };
  }

  const authInfo: AuthInfo = {
    token: verified.token,
    clientId: verified.clientId,
    scopes: verified.scopes,
    expiresAt: verified.expiresAt,
    resource: new URL(verified.resource),
  };

  return { authInfo };
}

// Adjunta encabezados CORS a cualquier respuesta emitida por el transporte MCP
function withCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  const cors = buildMcpCorsHeaders();
  for (const [key, value] of Object.entries(cors)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Asegura compatibilidad en modo JSON response con proxies o clientes que envían Accept: application/json o */*
async function normalizePostRequest(request: Request): Promise<Request> {
  const accept = (request.headers.get("accept") || "").toLowerCase();
  const aceptaJson =
    accept.includes("application/json") || accept.includes("*/*") || accept === "";
  const yaTieneAmbos =
    accept.includes("application/json") && accept.includes("text/event-stream");

  if (!aceptaJson || yaTieneAmbos) {
    return request;
  }

  const headers = new Headers(request.headers);
  headers.set("accept", "application/json, text/event-stream");
  const bodyText = await request.text();
  return new Request(request.url, {
    method: "POST",
    headers,
    body: bodyText,
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: buildMcpCorsHeaders(),
  });
}

export async function POST(request: Request) {
  const { authInfo, errorResponse } = await autenticarBearer(request);
  if (errorResponse) {
    return errorResponse;
  }

  // Instancias frescas por request para ejecución 100% stateless en Vercel Serverless
  const server = createTangoFacturaMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const normalizedRequest = await normalizePostRequest(request);
    const response = await transport.handleRequest(normalizedRequest, {
      authInfo,
    });
    return withCorsHeaders(response);
  } catch {
    return Response.json(
      {
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Error interno al procesar la solicitud MCP.",
        },
        id: null,
      },
      {
        status: 500,
        headers: buildMcpCorsHeaders(),
      }
    );
  } finally {
    await server.close().catch(() => {});
  }
}

export async function GET(request: Request) {
  // Autenticar primero para que clientes sin token descubran OAuth mediante 401 + WWW-Authenticate (RFC 9728)
  const { errorResponse } = await autenticarBearer(request);
  if (errorResponse) {
    return errorResponse;
  }

  // En modo stateless Serverless no se mantienen streams SSE independientes sin sesión (especificación MCP Streamable HTTP)
  return Response.json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message:
          "Este servidor MCP opera en modo Streamable HTTP stateless; enviá las operaciones JSON-RPC mediante POST /mcp.",
      },
      id: null,
    },
    {
      status: 405,
      headers: {
        Allow: "POST, DELETE, OPTIONS",
        ...buildMcpCorsHeaders(),
      },
    }
  );
}

export async function DELETE(request: Request) {
  const { authInfo, errorResponse } = await autenticarBearer(request);
  if (errorResponse) {
    return errorResponse;
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    const response = await transport.handleRequest(request, { authInfo });
    return withCorsHeaders(response);
  } finally {
    await transport.close().catch(() => {});
  }
}
