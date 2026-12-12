import {
  buildMcpCorsHeaders,
  buildProtectedResourceMetadata,
  getPublicOrigin,
} from "@/lib/mcp/oauth";

// Endpoint RFC 9728 con sufijo de ruta del recurso (/mcp) para clientes MCP que resuelven el path específico
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);
  return Response.json(buildProtectedResourceMetadata(origin), {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
      ...buildMcpCorsHeaders("GET, OPTIONS"),
    },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: buildMcpCorsHeaders("GET, OPTIONS"),
  });
}
