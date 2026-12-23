import { NextResponse } from "next/server";
import { z } from "zod";
import {
  crearTokenSesionEnvios,
  ENVIOS_COOKIE_NAME,
  ENVIOS_SESSION_MAX_AGE_SECONDS,
  obtenerOpcionesCookieSesion,
  tieneSesionPinValida,
  verificarPinEnvios,
} from "@/lib/envios-auth";

// Autenticación por PIN para el módulo privado de repartos (/envios)

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginSchema = z.object({
  pin: z.string().trim().min(1, "Ingresá el PIN de acceso."),
});

// Consulta si la sesión actual sigue vigente
export async function GET() {
  const autenticado = await tieneSesionPinValida();
  return NextResponse.json({ autenticado });
}

// Valida el PIN y emite cookie HttpOnly firmada con jose (duración 30 días)
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "El formato del PIN es inválido.",
        },
        { status: 400 }
      );
    }

    const valido = verificarPinEnvios(parsed.data.pin);
    if (!valido) {
      return NextResponse.json(
        { error: "PIN incorrecto. Verificá el código e intentá de nuevo." },
        { status: 401 }
      );
    }

    const token = await crearTokenSesionEnvios();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ENVIOS_COOKIE_NAME,
      token,
      obtenerOpcionesCookieSesion(ENVIOS_SESSION_MAX_AGE_SECONDS)
    );
    return response;
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error interno al autenticar en NEA Envíos.";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }
}

// Cierra sesión eliminando la cookie HttpOnly
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ENVIOS_COOKIE_NAME, "", obtenerOpcionesCookieSesion(0));
  return response;
}
