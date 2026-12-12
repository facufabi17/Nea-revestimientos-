import {
  escapeHtml,
  getMcpResourceUrl,
  getMissingOAuthEnvVars,
  getOAuthConfig,
  getPublicOrigin,
  isAllowedRedirectUri,
  normalizeScope,
  safeEqual,
  signAuthorizationCode,
} from "@/lib/mcp/oauth";

// Endpoint OAuth 2.1 de autorización (/api/oauth/authorize)
// Muestra una pantalla de consentimiento protegida por MCP_ADMIN_PASSWORD y emite un authorization_code firmado (JWT, 5 min).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AuthorizeParams {
  clientId: string;
  responseType: string;
  redirectUri: string;
  state: string;
  scope: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  resource: string;
}

const HTML_SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  // Se permite https: en form-action porque Chrome aplica esta directiva también a la redirección 302
  // tras el POST hacia Google/Gemini (oauth-redirect.googleusercontent.com -> gemini.google.com).
  // El destino exacto sigue validándose estrictamente en el servidor contra allowedRedirectOrigins.
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https:; frame-ancestors 'none'",
};

function renderErrorPage(titulo: string, detalle: string, status = 400): Response {
  const html = `<!doctype html>
<html lang="es-AR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(titulo)} — NEA Revestimientos MCP</title>
    <style>
      body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #F6F5F2; color: #18181B; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
      .card { width: 100%; max-width: 460px; background: #FFFFFF; border: 1px solid #E4E2DC; padding: 32px; box-shadow: 0 12px 32px rgba(24,24,27,0.06); }
      .badge { display: inline-block; background: #3D3D3D; color: #FFFFFF; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; padding: 5px 10px; }
      h1 { margin: 16px 0 10px; font-size: 22px; font-weight: 600; }
      p { margin: 0; color: #52525B; font-size: 14px; line-height: 1.6; }
    </style>
  </head>
  <body>
    <main class="card">
      <span class="badge">NEA Revestimientos · MCP OAuth</span>
      <h1>${escapeHtml(titulo)}</h1>
      <p>${escapeHtml(detalle)}</p>
    </main>
  </body>
</html>`;

  return new Response(html, {
    status,
    headers: HTML_SECURITY_HEADERS,
  });
}

function renderAuthorizePage(
  params: AuthorizeParams,
  origin: string,
  errorMessage?: string
): Response {
  const redirectHost = (() => {
    try {
      return new URL(params.redirectUri).origin;
    } catch {
      return params.redirectUri;
    }
  })();

  const scopes = params.scope.split(/\s+/).filter(Boolean);
  const errorBlock = errorMessage
    ? `<div class="error" role="alert">${escapeHtml(errorMessage)}</div>`
    : "";

  const html = `<!doctype html>
<html lang="es-AR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Autorizar conexión MCP — NEA Revestimientos S.R.L.</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #F6F5F2; color: #18181B; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
      .card { width: 100%; max-width: 480px; background: #FFFFFF; border: 1px solid #E4E2DC; padding: 32px; box-shadow: 0 14px 36px rgba(24,24,27,0.08); }
      .header { display: flex; align-items: center; gap: 14px; padding-bottom: 20px; border-bottom: 1px solid #E4E2DC; }
      .logo { width: 48px; height: 48px; border-radius: 9999px; background: #3D3D3D; color: #FFFFFF; display: grid; place-items: center; font-weight: 600; font-size: 13px; letter-spacing: 0.12em; line-height: 1.05; text-align: center; flex-shrink: 0; }
      .title-wrap h1 { margin: 0; font-size: 19px; font-weight: 600; color: #18181B; }
      .title-wrap p { margin: 3px 0 0; font-size: 12px; color: #52525B; }
      .highlight { display: inline-block; background: #25B5DC; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 3px 8px; margin-top: 18px; }
      .lead { margin: 12px 0 18px; font-size: 14px; line-height: 1.55; color: #3F3F46; }
      .meta { background: #F6F5F2; border: 1px solid #E4E2DC; padding: 14px; font-size: 12.5px; color: #3F3F46; margin-bottom: 20px; }
      .meta div { margin-bottom: 6px; word-break: break-word; }
      .meta div:last-child { margin-bottom: 0; }
      .meta strong { color: #18181B; }
      .scopes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
      .scope-pill { background: #E8F8FC; color: #18181B; border: 1px solid #25B5DC; padding: 2px 8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
      .error { background: #FEF2F2; border-left: 3px solid #DC2626; color: #991B1B; padding: 10px 12px; font-size: 13px; margin-bottom: 16px; }
      label { display: block; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #3D3D3D; margin-bottom: 8px; }
      input[type="password"] { width: 100%; padding: 11px 12px; border: 1px solid #D4D4D8; font-size: 14px; color: #18181B; background: #FFFFFF; }
      input[type="password"]:focus { outline: 2px solid #25B5DC; border-color: #25B5DC; }
      .actions { display: flex; gap: 10px; margin-top: 20px; }
      button { flex: 1; padding: 12px 16px; font-size: 14px; font-weight: 600; cursor: pointer; border: 1px solid transparent; transition: background 0.15s ease; }
      .btn-primary { background: #25B5DC; color: #FFFFFF; }
      .btn-primary:hover { background: #1C98BA; }
      .btn-secondary { background: #FFFFFF; color: #3D3D3D; border-color: #E4E2DC; }
      .btn-secondary:hover { background: #F6F5F2; }
      .note { margin-top: 16px; font-size: 11.5px; color: #71717A; line-height: 1.5; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="header">
        <div class="logo" aria-hidden="true">NEA<br />rev</div>
        <div class="title-wrap">
          <h1>NEA Revestimientos S.R.L.</h1>
          <p>Autorización de conector MCP · Tango Factura Online</p>
        </div>
      </div>

      <span class="highlight">Solicitud de acceso OAuth 2.1</span>
      <p class="lead">
        Una aplicación externa solicita permiso para conectarse al servidor MCP remoto de Tango Factura Online en <strong>${escapeHtml(origin)}/mcp</strong>.
      </p>

      <div class="meta">
        <div><strong>Cliente:</strong> ${escapeHtml(params.clientId)}</div>
        <div><strong>Destino de redirección:</strong> ${escapeHtml(redirectHost)}</div>
        <div>
          <strong>Permisos solicitados:</strong>
          <div class="scopes">
            ${scopes
              .map((s) => `<span class="scope-pill">${escapeHtml(s)}</span>`)
              .join("")}
          </div>
        </div>
      </div>

      ${errorBlock}

      <form method="POST" action="/api/oauth/authorize" autocomplete="off">
        <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
        <input type="hidden" name="response_type" value="${escapeHtml(params.responseType)}" />
        <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
        <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
        <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />
        <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
        <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
        <input type="hidden" name="resource" value="${escapeHtml(params.resource)}" />

        <label for="admin-password">Contraseña de administrador</label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autofocus
          placeholder="Ingresá la contraseña de autorización MCP"
        />

        <div class="actions">
          <button type="submit" name="decision" value="approve" class="btn-primary">
            Autorizar conexión
          </button>
          <button type="submit" name="decision" value="deny" formnovalidate class="btn-secondary">
            Cancelar
          </button>
        </div>
      </form>

      <p class="note">
        Esta verificación impide que terceros vinculen tu cuenta de Tango Factura Online. Todas las operaciones de escritura seguirán requiriendo confirmación explícita antes de ejecutarse.
      </p>
    </main>
  </body>
</html>`;

  return new Response(html, {
    status: errorMessage ? 401 : 200,
    headers: HTML_SECURITY_HEADERS,
  });
}

function redirectWithError(
  redirectUri: string,
  error: string,
  errorDescription: string,
  state?: string
): Response {
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  url.searchParams.set("error_description", errorDescription);
  if (state) {
    url.searchParams.set("state", state);
  }
  return Response.redirect(url.toString(), 302);
}

// Valida parámetros OAuth 2.1 antes de mostrar el formulario o emitir el código
function validarParametrosAuthorize(
  params: AuthorizeParams,
  origin: string
): { errorResponse?: Response; normalizedScope?: string; resolvedResource?: string } {
  const config = getOAuthConfig();
  const faltantes = getMissingOAuthEnvVars(config);
  if (faltantes.length > 0) {
    return {
      errorResponse: renderErrorPage(
        "Servidor OAuth sin configurar",
        "Faltan variables de entorno de seguridad OAuth en el servidor.",
        500
      ),
    };
  }

  // Nunca redirigir si client_id o redirect_uri no son válidos (prevención de Open Redirect)
  if (!params.clientId || !safeEqual(params.clientId, config.clientId)) {
    return {
      errorResponse: renderErrorPage(
        "Cliente OAuth no reconocido",
        "El parámetro client_id no coincide con el cliente configurado en este servidor."
      ),
    };
  }

  if (
    !params.redirectUri ||
    !isAllowedRedirectUri(params.redirectUri, config.allowedRedirectOrigins)
  ) {
    return {
      errorResponse: renderErrorPage(
        "URL de redirección no permitida",
        "El parámetro redirect_uri debe usar HTTPS y pertenecer a un origen autorizado de Google/Gemini."
      ),
    };
  }

  if (params.responseType !== "code") {
    return {
      errorResponse: redirectWithError(
        params.redirectUri,
        "unsupported_response_type",
        "Solo se admite response_type=code.",
        params.state
      ),
    };
  }

  // Si el cliente envía PKCE, exigir estrictamente el método S256
  if (params.codeChallenge) {
    if (params.codeChallengeMethod !== "S256") {
      return {
        errorResponse: redirectWithError(
          params.redirectUri,
          "invalid_request",
          "Cuando se usa PKCE solo se admite code_challenge_method=S256.",
          params.state
        ),
      };
    }
  } else if (params.codeChallengeMethod && params.codeChallengeMethod !== "S256") {
    return {
      errorResponse: redirectWithError(
        params.redirectUri,
        "invalid_request",
        "Método PKCE no soportado; usá S256.",
        params.state
      ),
    };
  }

  const normalizedScope = normalizeScope(params.scope);
  const resolvedResource = params.resource || getMcpResourceUrl(origin);

  return { normalizedScope, resolvedResource };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getPublicOrigin(request);

  const params: AuthorizeParams = {
    clientId: (url.searchParams.get("client_id") || "").trim(),
    responseType: (url.searchParams.get("response_type") || "").trim(),
    redirectUri: (url.searchParams.get("redirect_uri") || "").trim(),
    state: url.searchParams.get("state") || "",
    scope: url.searchParams.get("scope") || "",
    codeChallenge: (url.searchParams.get("code_challenge") || "").trim(),
    codeChallengeMethod: (
      url.searchParams.get("code_challenge_method") || ""
    ).trim(),
    resource: (url.searchParams.get("resource") || "").trim(),
  };

  const validacion = validarParametrosAuthorize(params, origin);
  if (validacion.errorResponse) {
    return validacion.errorResponse;
  }

  return renderAuthorizePage(
    {
      ...params,
      scope: validacion.normalizedScope || "mcp:read mcp:write",
      resource: validacion.resolvedResource || getMcpResourceUrl(origin),
    },
    origin
  );
}

export async function POST(request: Request) {
  const origin = getPublicOrigin(request);
  const config = getOAuthConfig();

  let formEntries: URLSearchParams;
  try {
    const bodyText = await request.text();
    formEntries = new URLSearchParams(bodyText);
  } catch {
    return renderErrorPage(
      "Solicitud inválida",
      "No se pudieron leer los datos del formulario de autorización."
    );
  }

  const params: AuthorizeParams = {
    clientId: (formEntries.get("client_id") || "").trim(),
    responseType: (formEntries.get("response_type") || "").trim(),
    redirectUri: (formEntries.get("redirect_uri") || "").trim(),
    state: formEntries.get("state") || "",
    scope: formEntries.get("scope") || "",
    codeChallenge: (formEntries.get("code_challenge") || "").trim(),
    codeChallengeMethod: (
      formEntries.get("code_challenge_method") || ""
    ).trim(),
    resource: (formEntries.get("resource") || "").trim(),
  };

  const validacion = validarParametrosAuthorize(params, origin);
  if (validacion.errorResponse) {
    return validacion.errorResponse;
  }

  const decision = (formEntries.get("decision") || "approve").trim();
  if (decision === "deny") {
    return redirectWithError(
      params.redirectUri,
      "access_denied",
      "El administrador canceló la autorización.",
      params.state
    );
  }

  const password = formEntries.get("password") || "";
  if (!safeEqual(password, config.adminPassword)) {
    return renderAuthorizePage(
      {
        ...params,
        scope: validacion.normalizedScope || "mcp:read mcp:write",
        resource: validacion.resolvedResource || getMcpResourceUrl(origin),
      },
      origin,
      "Contraseña incorrecta. Verificá tu clave de administrador e intentá nuevamente."
    );
  }

  const scopeFinal = validacion.normalizedScope || "mcp:read mcp:write";
  const resourceFinal = validacion.resolvedResource || getMcpResourceUrl(origin);

  const code = await signAuthorizationCode({
    jwtSecret: config.jwtSecret,
    issuer: origin,
    clientId: config.clientId,
    redirectUri: params.redirectUri,
    scope: scopeFinal,
    resource: resourceFinal,
    codeChallenge: params.codeChallenge || undefined,
    codeChallengeMethod: params.codeChallenge ? "S256" : undefined,
  });

  const redirectUrl = new URL(params.redirectUri);
  redirectUrl.searchParams.set("code", code);
  if (params.state) {
    redirectUrl.searchParams.set("state", params.state);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: redirectUrl.toString(),
      "Cache-Control": "no-store",
      Pragma: "no-cache",
    },
  });
}
