import { createHash, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

// Utilidades de autenticación segura para el módulo privado de repartos (/envios).
// Soporta sesión persistente por cookie HttpOnly firmada con JWT (30 días) y
// token Bearer exclusivo para sincronización automatizada (ENVIOS_SYNC_SECRET).

export const ENVIOS_COOKIE_NAME = "nea_envios_session";
export const ENVIOS_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 días

const JWT_ISSUER = "nea-revestimientos-envios";
const JWT_AUDIENCE = "nea-envios-app";

// Comparación segura en tiempo constante utilizando hash SHA-256 de longitud fija
function compararEnTiempoConstante(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a, "utf8").digest();
  const hashB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(hashA, hashB);
}

function obtenerClaveJwt(): Uint8Array {
  const secret = process.env.ENVIOS_SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "La variable de entorno ENVIOS_SESSION_SECRET no está configurada o es demasiado corta."
    );
  }
  return new TextEncoder().encode(secret);
}

// Verifica el PIN ingresado por el repartidor o la oficina contra ENVIOS_APP_PIN
export function verificarPinEnvios(pinIngresado: string): boolean {
  const pinEsperado = process.env.ENVIOS_APP_PIN?.trim();
  if (!pinEsperado) {
    throw new Error("La variable de entorno ENVIOS_APP_PIN no está configurada.");
  }
  return compararEnTiempoConstante(pinIngresado.trim(), pinEsperado);
}

// Verifica el header Authorization: Bearer <ENVIOS_SYNC_SECRET> para automatizaciones
export function verificarSyncBearer(authHeader: string | null): boolean {
  const syncSecret = process.env.ENVIOS_SYNC_SECRET?.trim();
  if (!syncSecret || !authHeader) {
    return false;
  }
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match?.[1]) {
    return false;
  }
  return compararEnTiempoConstante(match[1].trim(), syncSecret);
}

// Emite un JWT firmado válido por 30 días para guardar en cookie HttpOnly
export async function crearTokenSesionEnvios(): Promise<string> {
  const key = obtenerClaveJwt();
  return new SignJWT({ role: "reparto" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setExpirationTime(`${ENVIOS_SESSION_MAX_AGE_SECONDS}s`)
    .sign(key);
}

// Valida la firma y expiración de un token de sesión
export async function verificarTokenSesionEnvios(
  token: string | undefined
): Promise<boolean> {
  if (!token) {
    return false;
  }
  try {
    const key = obtenerClaveJwt();
    await jwtVerify(token, key, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    return true;
  } catch {
    return false;
  }
}

// Verifica si el request actual posee una cookie de sesión PIN válida
export async function tieneSesionPinValida(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ENVIOS_COOKIE_NAME)?.value;
  return verificarTokenSesionEnvios(token);
}

// Verifica acceso de lectura a /api/envios (cookie PIN válida O Bearer de sincronización)
export async function verificarAccesoLecturaEnvios(
  request: Request
): Promise<"session" | "sync" | null> {
  if (verificarSyncBearer(request.headers.get("authorization"))) {
    return "sync";
  }
  if (await tieneSesionPinValida()) {
    return "session";
  }
  return null;
}

// Opciones estándar de cookie HttpOnly para sesiones de /envios
export function obtenerOpcionesCookieSesion(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
