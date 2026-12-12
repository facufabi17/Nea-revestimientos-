import {
  ACCESS_TOKEN_TTL_SECONDS,
  buildMcpCorsHeaders,
  extractClientCredentials,
  getMcpResourceUrl,
  getMissingOAuthEnvVars,
  getOAuthConfig,
  getPublicOrigin,
  normalizeScope,
  safeEqual,
  signAccessToken,
  signRefreshToken,
  verifyAuthorizationCode,
  verifyPkceS256,
  verifyRefreshToken,
} from "@/lib/mcp/oauth";

// Endpoint OAuth 2.1 de emisión y renovación de tokens (/api/oauth/token)
// Soporta authorization_code (con PKCE S256), refresh_token y client_credentials en modo 100% stateless.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOKEN_BASE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
  Pragma: "no-cache",
  ...buildMcpCorsHeaders("POST, OPTIONS"),
};

function oauthError(
  error: string,
  description: string,
  status = 400,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(
    {
      error,
      error_description: description,
    },
    {
      status,
      headers: {
        ...TOKEN_BASE_HEADERS,
        ...extraHeaders,
      },
    }
  );
}

// Parsea el cuerpo del request tanto en application/x-www-form-urlencoded como en application/json
async function parseTokenRequestBody(
  request: Request
): Promise<Record<string, string> | null> {
  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  try {
    if (contentType.includes("application/json")) {
      const json: unknown = await request.json();
      if (!json || typeof json !== "object" || Array.isArray(json)) {
        return null;
      }
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(json as Record<string, unknown>)) {
        if (typeof v === "string") {
          out[k] = v;
        } else if (typeof v === "number" || typeof v === "boolean") {
          out[k] = String(v);
        }
      }
      return out;
    }

    const text = await request.text();
    const form = new URLSearchParams(text);
    const out: Record<string, string> = {};
    form.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  } catch {
    return null;
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: buildMcpCorsHeaders("POST, OPTIONS"),
  });
}

export async function POST(request: Request) {
  const config = getOAuthConfig();
  const faltantes = getMissingOAuthEnvVars(config);
  if (faltantes.length > 0) {
    return oauthError(
      "server_error",
      "Faltan variables de entorno de configuración OAuth en el servidor.",
      500
    );
  }

  const body = await parseTokenRequestBody(request);
  if (!body) {
    return oauthError(
      "invalid_request",
      "El cuerpo de la solicitud debe estar en formato form-urlencoded o JSON válido."
    );
  }

  // Autenticación obligatoria del cliente en tiempo constante (Basic o client_secret_post)
  const creds = extractClientCredentials(request, body);
  if (
    !creds ||
    !safeEqual(creds.clientId, config.clientId) ||
    !safeEqual(creds.clientSecret, config.clientSecret)
  ) {
    return oauthError(
      "invalid_client",
      "Credenciales de cliente OAuth inválidas.",
      401,
      { "WWW-Authenticate": 'Basic realm="NEA MCP OAuth"' }
    );
  }

  const origin = getPublicOrigin(request);
  const resourceUrl = getMcpResourceUrl(origin);
  const grantType = (body.grant_type || "").trim();

  // 1) Flujo authorization_code (+ validación PKCE S256 si fue enviado en authorize)
  if (grantType === "authorization_code") {
    const code = (body.code || "").trim();
    const redirectUri = (body.redirect_uri || "").trim();
    const codeVerifier = (body.code_verifier || "").trim();

    if (!code || !redirectUri) {
      return oauthError(
        "invalid_request",
        "Los parámetros code y redirect_uri son obligatorios para grant_type=authorization_code."
      );
    }

    const claims = await verifyAuthorizationCode(code, config.jwtSecret, origin);
    if (!claims) {
      return oauthError(
        "invalid_grant",
        "El código de autorización es inválido o expiró."
      );
    }

    if (
      !safeEqual(claims.client_id, creds.clientId) ||
      claims.redirect_uri !== redirectUri
    ) {
      return oauthError(
        "invalid_grant",
        "El código de autorización no corresponde al cliente o redirect_uri indicado."
      );
    }

    if (claims.code_challenge) {
      if (!codeVerifier || !verifyPkceS256(codeVerifier, claims.code_challenge)) {
        return oauthError(
          "invalid_grant",
          "La verificación PKCE (code_verifier S256) falló."
        );
      }
    }

    const scope = normalizeScope(claims.scope);
    const audience = resourceUrl;

    const [accessToken, refreshToken] = await Promise.all([
      signAccessToken({
        jwtSecret: config.jwtSecret,
        issuer: origin,
        audience,
        clientId: creds.clientId,
        scope,
      }),
      signRefreshToken({
        jwtSecret: config.jwtSecret,
        issuer: origin,
        clientId: creds.clientId,
        scope,
        resource: audience,
      }),
    ]);

    return Response.json(
      {
        access_token: accessToken,
        refresh_token: refreshToken,
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        scope,
      },
      { status: 200, headers: TOKEN_BASE_HEADERS }
    );
  }

  // 2) Flujo refresh_token (rotación stateless de tokens)
  if (grantType === "refresh_token") {
    const refreshToken = (body.refresh_token || "").trim();
    if (!refreshToken) {
      return oauthError(
        "invalid_request",
        "El parámetro refresh_token es obligatorio."
      );
    }

    const claims = await verifyRefreshToken(
      refreshToken,
      config.jwtSecret,
      origin
    );
    if (!claims || !safeEqual(claims.client_id, creds.clientId)) {
      return oauthError(
        "invalid_grant",
        "El refresh_token es inválido o expiró."
      );
    }

    const scope = body.scope
      ? normalizeScope(body.scope)
      : normalizeScope(claims.scope);

    const [newAccessToken, newRefreshToken] = await Promise.all([
      signAccessToken({
        jwtSecret: config.jwtSecret,
        issuer: origin,
        audience: resourceUrl,
        clientId: creds.clientId,
        scope,
      }),
      signRefreshToken({
        jwtSecret: config.jwtSecret,
        issuer: origin,
        clientId: creds.clientId,
        scope,
        resource: resourceUrl,
      }),
    ]);

    return Response.json(
      {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        scope,
      },
      { status: 200, headers: TOKEN_BASE_HEADERS }
    );
  }

  // 3) Flujo client_credentials (para integraciones servidor-a-servidor)
  if (grantType === "client_credentials") {
    const scope = normalizeScope(body.scope);
    const accessToken = await signAccessToken({
      jwtSecret: config.jwtSecret,
      issuer: origin,
      audience: resourceUrl,
      clientId: creds.clientId,
      scope,
    });

    return Response.json(
      {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        scope,
      },
      { status: 200, headers: TOKEN_BASE_HEADERS }
    );
  }

  return oauthError(
    "unsupported_grant_type",
    "Tipo de grant no soportado. Usá authorization_code, refresh_token o client_credentials."
  );
}
