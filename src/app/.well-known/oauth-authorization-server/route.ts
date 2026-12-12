import {
  buildAuthorizationServerMetadata,
  buildMcpCorsHeaders,
  getPublicOrigin,
} from "@/lib/mcp/oauth";

// Endpoint RFC 8414 de metadatos del servidor de autorización OAuth 2.1
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);
  return Response.json(buildAuthorizationServerMetadata(origin), {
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
