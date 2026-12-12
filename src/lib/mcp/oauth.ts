import crypto from "node:crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";

// Utilidades criptográficas y de protocolo para OAuth 2.1 stateless (sin base de datos),
// diseñado para conectar el servidor MCP remoto en Vercel desde la app de Gemini.

export const MCP_RESOURCE_PATH = "/mcp";
export const MCP_SUPPORTED_SCOPES = ["mcp:read", "mcp:write"] as const;
export const ACCESS_TOKEN_TTL_SECONDS = 3600; // 1 hora
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 días
export const AUTH_CODE_TTL_SECONDS = 300; // 5 minutos

// Orígenes HTTPS de Google/Gemini habilitados por defecto para redirect_uri
export const DEFAULT_ALLOWED_REDIRECT_ORIGINS = [
  "https://gemini.google.com",
  "https://vertexaisearch.cloud.google.com",
  "https://*.google.com",
  "https://*.googleusercontent.com",
] as const;

export interface OAuthServerConfig {
  clientId: string;
  clientSecret: string;
  jwtSecret: string;
  adminPassword: string;
  allowedRedirectOrigins: string[];
}

export interface AuthorizationCodeClaims extends JWTPayload {
  typ: "oauth_code";
  client_id: string;
  redirect_uri: string;
  code_challenge?: string;
  code_challenge_method?: "S256";
  scope: string;
  resource: string;
}

export interface AccessTokenClaims extends JWTPayload {
  typ: "access_token";
  client_id: string;
  scope: string;
}

export interface RefreshTokenClaims extends JWTPayload {
  typ: "refresh_token";
  client_id: string;
  scope: string;
  resource: string;
}

export interface VerifiedAccessToken {
  token: string;
  clientId: string;
  scopes: string[];
  expiresAt?: number;
  resource: string;
}

// Obtiene la configuración OAuth desde variables de entorno sin exponer secretos
export function getOAuthConfig(): OAuthServerConfig {
  const clientId = (process.env.MCP_OAUTH_CLIENT_ID || "").trim();
  const clientSecret = (process.env.MCP_OAUTH_CLIENT_SECRET || "").trim();
  const jwtSecret = (process.env.MCP_OAUTH_JWT_SECRET || "").trim();
  const adminPassword = (process.env.MCP_ADMIN_PASSWORD || "").trim();

  const rawOrigins = (process.env.MCP_OAUTH_ALLOWED_REDIRECT_ORIGINS || "").trim();
  const allowedRedirectOrigins = rawOrigins
    ? rawOrigins
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [...DEFAULT_ALLOWED_REDIRECT_ORIGINS];

  return {
    clientId,
    clientSecret,
    jwtSecret,
    adminPassword,
    allowedRedirectOrigins,
  };
}

// Verifica que la configuración mínima de OAuth esté presente
export function getMissingOAuthEnvVars(config: OAuthServerConfig): string[] {
  const faltantes: string[] = [];
  if (!config.clientId) faltantes.push("MCP_OAUTH_CLIENT_ID");
  if (!config.clientSecret) faltantes.push("MCP_OAUTH_CLIENT_SECRET");
  if (!config.jwtSecret) faltantes.push("MCP_OAUTH_JWT_SECRET");
  if (!config.adminPassword) faltantes.push("MCP_ADMIN_PASSWORD");
  return faltantes;
}

// Determina el origen público (esquema + host) respetando proxies de Vercel y desarrollo local
export function getPublicOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const hostHeader = request.headers.get("host")?.trim();
  const host = forwardedHost || hostHeader;

  if (host) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const esLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("[::1]");
    const proto = forwardedProto || (esLocal ? "http" : "https");
    return `${proto}://${host}`.replace(/\/+$/, "");
  }

  return new URL(request.url).origin.replace(/\/+$/, "");
}

// Construye la URL absoluta del recurso MCP protegido
export function getMcpResourceUrl(origin: string): string {
  return `${origin.replace(/\/+$/, "")}${MCP_RESOURCE_PATH}`;
}

// Comparación criptográfica en tiempo constante sobre digest SHA-256 (no filtra longitud ni contenido)
export function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Normaliza y filtra los scopes pedidos contra los scopes soportados por el servidor
export function normalizeScope(requestedScope?: string | null): string {
  if (!requestedScope || !requestedScope.trim()) {
    return MCP_SUPPORTED_SCOPES.join(" ");
  }
  const solicitados = requestedScope
    .trim()
    .split(/\s+/)
    .filter((scope) =>
      (MCP_SUPPORTED_SCOPES as readonly string[]).includes(scope)
    );

  if (solicitados.length === 0) {
    return MCP_SUPPORTED_SCOPES.join(" ");
  }

  return Array.from(new Set(solicitados)).join(" ");
}

// Valida que un redirect_uri sea seguro y pertenezca a un origen permitido
export function isAllowedRedirectUri(
  redirectUri: string,
  allowedPatterns: string[]
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(redirectUri);
  } catch {
    return false;
  }

  // OAuth 2.1 prohíbe fragmentos y credenciales embebidas en redirect_uri
  if (parsed.hash || parsed.username || parsed.password) {
    return false;
  }

  const targetProto = parsed.protocol.toLowerCase();
  const targetHost = parsed.hostname.toLowerCase();
  const targetPort = parsed.port;

  for (const patternRaw of allowedPatterns) {
    const pattern = patternRaw.trim().toLowerCase();
    if (!pattern) continue;

    // Coincidencia para comodines de subdominio HTTPS (ej. https://*.google.com)
    const wildcardMatch = pattern.match(/^(https?):\/\/\*\.([^/:]+)(?::(\d+))?$/);
    if (wildcardMatch) {
      const patternProto = `${wildcardMatch[1]}:`;
      const baseDomain = wildcardMatch[2];
      const patternPort = wildcardMatch[3] || "";

      if (patternProto !== "https:") continue;
      if (targetProto !== "https:") continue;
      if (patternPort && targetPort !== patternPort) continue;
      if (!patternPort && targetPort !== "") continue;

      if (baseDomain && targetHost.endsWith(`.${baseDomain}`) && targetHost.length > baseDomain.length + 1) {
        return true;
      }
      continue;
    }

    // Coincidencia exacta de origen (permite http únicamente si el patrón explícito es localhost/127.0.0.1)
    let patternUrl: URL;
    try {
      patternUrl = new URL(pattern);
    } catch {
      continue;
    }

    const patternIsHttps = patternUrl.protocol === "https:";
    const patternIsLocalHttp =
      patternUrl.protocol === "http:" &&
      (patternUrl.hostname === "localhost" || patternUrl.hostname === "127.0.0.1");

    if (!patternIsHttps && !patternIsLocalHttp) {
      continue;
    }

    if (parsed.origin.toLowerCase() === patternUrl.origin.toLowerCase()) {
      return true;
    }
  }

  return false;
}

// Verifica PKCE S256 según RFC 7636: BASE64URL(SHA256(code_verifier)) === code_challenge
export function verifyPkceS256(
  codeVerifier: string,
  codeChallenge: string
): boolean {
  if (
    codeVerifier.length < 43 ||
    codeVerifier.length > 128 ||
    !/^[A-Za-z0-9\-._~]+$/.test(codeVerifier)
  ) {
    return false;
  }

  const computedChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");

  return safeEqual(computedChallenge, codeChallenge);
}

function getSigningKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

// Firma un authorization_code stateless de corta duración (5 minutos)
export async function signAuthorizationCode(params: {
  jwtSecret: string;
  issuer: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  resource: string;
  codeChallenge?: string;
  codeChallengeMethod?: "S256";
}): Promise<string> {
  const payload: AuthorizationCodeClaims = {
    typ: "oauth_code",
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    scope: params.scope,
    resource: params.resource,
    ...(params.codeChallenge
      ? {
          code_challenge: params.codeChallenge,
          code_challenge_method: params.codeChallengeMethod ?? "S256",
        }
      : {}),
  };

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(params.issuer)
    .setSubject(params.clientId)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${AUTH_CODE_TTL_SECONDS}s`)
    .sign(getSigningKey(params.jwtSecret));
}

// Verifica y decodifica un authorization_code emitido por este servidor
export async function verifyAuthorizationCode(
  code: string,
  jwtSecret: string,
  expectedIssuer: string
): Promise<AuthorizationCodeClaims | null> {
  try {
    const { payload } = await jwtVerify(code, getSigningKey(jwtSecret), {
      algorithms: ["HS256"],
      issuer: expectedIssuer,
    });
    if (
      payload.typ !== "oauth_code" ||
      typeof payload.client_id !== "string" ||
      typeof payload.redirect_uri !== "string" ||
      typeof payload.scope !== "string" ||
      typeof payload.resource !== "string"
    ) {
      return null;
    }
    return payload as AuthorizationCodeClaims;
  } catch {
    return null;
  }
}

// Firma un access_token Bearer stateless (1 hora) con audiencia del recurso /mcp
export async function signAccessToken(params: {
  jwtSecret: string;
  issuer: string;
  audience: string;
  clientId: string;
  scope: string;
}): Promise<string> {
  const payload: AccessTokenClaims = {
    typ: "access_token",
    client_id: params.clientId,
    scope: params.scope,
  };

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(params.issuer)
    .setAudience(params.audience)
    .setSubject(params.clientId)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(getSigningKey(params.jwtSecret));
}

// Verifica un access_token Bearer entrante contra emisor, firma, vigencia y audiencia /mcp
export async function verifyAccessToken(
  token: string,
  jwtSecret: string,
  expectedIssuer: string,
  expectedAudience: string
): Promise<VerifiedAccessToken | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningKey(jwtSecret), {
      algorithms: ["HS256"],
      issuer: expectedIssuer,
      audience: expectedAudience,
    });

    if (
      payload.typ !== "access_token" ||
      typeof payload.client_id !== "string" ||
      typeof payload.scope !== "string"
    ) {
      return null;
    }

    return {
      token,
      clientId: payload.client_id,
      scopes: payload.scope.split(/\s+/).filter(Boolean),
      expiresAt: typeof payload.exp === "number" ? payload.exp : undefined,
      resource: expectedAudience,
    };
  } catch {
    return null;
  }
}

// Firma un refresh_token stateless (30 días)
export async function signRefreshToken(params: {
  jwtSecret: string;
  issuer: string;
  clientId: string;
  scope: string;
  resource: string;
}): Promise<string> {
  const payload: RefreshTokenClaims = {
    typ: "refresh_token",
    client_id: params.clientId,
    scope: params.scope,
    resource: params.resource,
  };

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(params.issuer)
    .setSubject(params.clientId)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_TTL_SECONDS}s`)
    .sign(getSigningKey(params.jwtSecret));
}

// Verifica un refresh_token emitido por este servidor
export async function verifyRefreshToken(
  refreshToken: string,
  jwtSecret: string,
  expectedIssuer: string
): Promise<RefreshTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(
      refreshToken,
      getSigningKey(jwtSecret),
      {
        algorithms: ["HS256"],
        issuer: expectedIssuer,
      }
    );

    if (
      payload.typ !== "refresh_token" ||
      typeof payload.client_id !== "string" ||
      typeof payload.scope !== "string" ||
      typeof payload.resource !== "string"
    ) {
      return null;
    }

    return payload as RefreshTokenClaims;
  } catch {
    return null;
  }
}

// Extrae credenciales del cliente OAuth desde Authorization Basic o cuerpo (client_secret_post)
export function extractClientCredentials(
  request: Request,
  bodyParams: Record<string, string>
): { clientId: string; clientSecret: string } | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("basic ")) {
    const encoded = authHeader.slice(6).trim();
    try {
      const decoded = Buffer.from(encoded, "base64").toString("utf8");
      const sepIndex = decoded.indexOf(":");
      if (sepIndex <= 0) return null;
      const rawId = decoded.slice(0, sepIndex);
      const rawSecret = decoded.slice(sepIndex + 1);

      const safeDecode = (val: string) => {
        try {
          return decodeURIComponent(val.replace(/\+/g, "%20"));
        } catch {
          return val;
        }
      };

      return {
        clientId: safeDecode(rawId),
        clientSecret: safeDecode(rawSecret),
      };
    } catch {
      return null;
    }
  }

  const clientId = bodyParams.client_id || "";
  const clientSecret = bodyParams.client_secret || "";
  if (clientId && clientSecret) {
    return { clientId, clientSecret };
  }

  return null;
}

// Encabezados CORS estándar para endpoints MCP y OAuth
export function buildMcpCorsHeaders(
  methods = "GET, POST, DELETE, OPTIONS"
): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, Mcp-Session-Id, MCP-Protocol-Version, Accept",
    "Access-Control-Expose-Headers":
      "Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate",
  };
}

// Construye la respuesta 401 estándar RFC 9728 con enlace al metadata del recurso protegido
export function buildUnauthorizedMcpResponse(
  origin: string,
  descripcion = "Se requiere un token Bearer válido para acceder al servidor MCP."
): Response {
  const resourceMetadataUrl = `${origin}/.well-known/oauth-protected-resource`;

  return new Response(
    JSON.stringify({
      error: "unauthorized",
      error_description: descripcion,
    }),
    {
      status: 401,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "WWW-Authenticate": `Bearer resource_metadata="${resourceMetadataUrl}"`,
        ...buildMcpCorsHeaders(),
      },
    }
  );
}

// Escapa caracteres HTML para prevenir inyección XSS en la pantalla de autorización
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Construye el documento de metadatos RFC 9728 (OAuth 2.0 Protected Resource Metadata)
export function buildProtectedResourceMetadata(origin: string) {
  return {
    resource: getMcpResourceUrl(origin),
    authorization_servers: [origin],
    bearer_methods_supported: ["header"],
    scopes_supported: [...MCP_SUPPORTED_SCOPES],
  };
}

// Construye el documento de metadatos RFC 8414 (OAuth 2.0 Authorization Server Metadata)
export function buildAuthorizationServerMetadata(origin: string) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/api/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    response_types_supported: ["code"],
    grant_types_supported: [
      "authorization_code",
      "refresh_token",
      "client_credentials",
    ],
    token_endpoint_auth_methods_supported: [
      "client_secret_post",
      "client_secret_basic",
    ],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: [...MCP_SUPPORTED_SCOPES],
  };
}
