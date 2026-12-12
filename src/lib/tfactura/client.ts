// Cliente HTTP autenticado para la API oficial de Tango Factura Online.
// Mantiene caché en memoria del token por instancia (TTL 10 minutos),
// reintento automático ante HTTP 401 y timeout de 30 segundos.

const DEFAULT_AUTH_URL =
  "https://www.tangofactura.com/Provisioning/GetAuthToken";
const DEFAULT_BASE_URL =
  "https://www.tangofactura.com/Services/Facturacion";
const TOKEN_TTL_MS = 600_000; // 10 minutos
const REQUEST_TIMEOUT_MS = 30_000; // 30 segundos

interface TokenCache {
  token: string | null;
  expiraEnMs: number;
}

// Caché de sesión por instancia de runtime (compatible con Vercel Serverless)
const tokenCache: TokenCache = {
  token: null,
  expiraEnMs: 0,
};

interface TangoConfig {
  authUrl: string;
  baseUrl: string;
  username: string;
  password: string;
  userSecret: string;
  userIdentifier: string;
  publicKey: string;
}

function leerConfiguracionTango(): TangoConfig {
  const authUrl = (process.env.TF_AUTH_URL || DEFAULT_AUTH_URL).trim();
  const baseUrl = (process.env.TF_BASE_URL || DEFAULT_BASE_URL).trim();
  const username = (process.env.TF_USERNAME || "").trim();
  const password = (process.env.TF_PASSWORD || "").trim();
  const userSecret = (process.env.TF_USER_SECRET || "").trim();
  const userIdentifier = (process.env.TF_USER_IDENTIFIER || "").trim();
  const publicKey = (process.env.TF_PUBLIC_KEY || "").trim();

  const faltantes: string[] = [];
  if (!username) faltantes.push("TF_USERNAME");
  if (!password) faltantes.push("TF_PASSWORD");
  if (!userSecret) faltantes.push("TF_USER_SECRET");
  if (!userIdentifier) faltantes.push("TF_USER_IDENTIFIER");
  if (!publicKey) faltantes.push("TF_PUBLIC_KEY");

  if (faltantes.length > 0) {
    throw new Error(
      `Faltan variables de entorno de Tango Factura: ${faltantes.join(", ")}.`
    );
  }

  return {
    authUrl,
    baseUrl,
    username,
    password,
    userSecret,
    userIdentifier,
    publicKey,
  };
}

function extraerTokenDeRespuesta(authData: unknown): string | null {
  if (typeof authData === "string") {
    const limpio = authData.trim().replace(/^"+|"+$/g, "");
    return limpio || null;
  }

  if (authData && typeof authData === "object") {
    const obj = authData as Record<string, unknown>;
    const dataAnidada =
      obj.Data && typeof obj.Data === "object"
        ? (obj.Data as Record<string, unknown>)
        : undefined;

    const candidato =
      obj.Token ??
      obj.token ??
      dataAnidada?.Token ??
      obj.access_token;

    if (typeof candidato === "string" && candidato.trim().length > 0) {
      return candidato.trim();
    }
  }

  return null;
}

// Obtiene el token de autenticación de Tango Factura Online con caché en memoria
async function obtenerToken(
  config: TangoConfig,
  forzarRenovacion = false
): Promise<string> {
  const ahora = Date.now();
  if (!forzarRenovacion && tokenCache.token && ahora < tokenCache.expiraEnMs) {
    return tokenCache.token;
  }

  const resp = await fetch(config.authUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      UserName: config.username,
      Password: config.password,
      UserSecret: config.userSecret,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!resp.ok) {
    throw new Error(
      `Error HTTP ${resp.status} al autenticar contra Tango Factura Online.`
    );
  }

  let authData: unknown;
  const texto = await resp.text();
  try {
    authData = JSON.parse(texto);
  } catch {
    authData = texto;
  }

  const token = extraerTokenDeRespuesta(authData);
  if (!token) {
    throw new Error(
      "No se pudo obtener un Token válido en la respuesta de Tango Factura."
    );
  }

  tokenCache.token = token;
  tokenCache.expiraEnMs = Date.now() + TOKEN_TTL_MS;
  return token;
}

// Ejecuta un POST autenticado contra un endpoint del servicio de Facturación de Tango Factura Online
export async function postTfactura(
  endpoint: string,
  payload?: Record<string, unknown> | null
): Promise<Record<string, unknown>> {
  const config = leerConfiguracionTango();
  const datos = payload ?? {};
  const baseLimpia = config.baseUrl.replace(/\/+$/, "");
  const endpointLimpio = endpoint.replace(/^\/+/, "");
  const url = `${baseLimpia}/${endpointLimpio}`;

  for (let intento = 0; intento < 2; intento++) {
    const token = await obtenerToken(config, intento === 1);
    const body = {
      UserIdentifier: config.userIdentifier,
      ApplicationPublicKey: config.publicKey,
      Token: token,
      ...datos,
    };

    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    // Si el token venció anticipadamente, renovar una vez y reintentar
    if (resp.status === 401 && intento === 0) {
      tokenCache.token = null;
      tokenCache.expiraEnMs = 0;
      continue;
    }

    const texto = await resp.text();

    if (resp.status >= 400) {
      let detalle: unknown = texto;
      try {
        detalle = JSON.parse(texto);
      } catch {
        // Conserva el detalle en texto plano si la API no devolvió JSON
      }
      return {
        error_http: resp.status,
        endpoint,
        detalle,
      };
    }

    if (!texto.trim()) {
      return { ok: true, endpoint };
    }

    try {
      const parsed: unknown = JSON.parse(texto);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return { resultado: parsed };
    } catch {
      return { resultado_texto: texto };
    }
  }

  return { error: `No se pudo completar la llamada a ${endpoint}.` };
}
