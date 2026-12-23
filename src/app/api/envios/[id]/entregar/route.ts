import { NextResponse } from "next/server";
import { z } from "zod";
import { tieneSesionPinValida } from "@/lib/envios-auth";
import {
  crearUrlFirmadaFirma,
  ENVIOS_FIRMAS_BUCKET,
  getSupabaseEnviosClient,
} from "@/lib/supabase-envios";
import type { EnvioConFirma, EnvioRecord } from "@/types/envios";

// Registro de entrega con firma táctil PNG en Supabase Storage (/api/envios/[id]/entregar)
// Protegido por cookie de sesión PIN válida.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_SIGNATURE_BYTES = 2 * 1024 * 1024; // 2 MB
const MIN_SIGNATURE_BYTES = 300; // Un PNG en blanco uniforme suele ser muy pequeño; además validamos trazo en cliente

const uuidSchema = z.string().uuid("ID de envío inválido.");

const entregarSchema = z.object({
  firma_base64: z
    .string()
    .trim()
    .min(100, "La firma del cliente es obligatoria."),
  recibido_por_nombre: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre completo de quien recibe."),
  recibido_por_dni: z
    .string()
    .trim()
    .max(30, "El DNI ingresado es demasiado largo.")
    .nullable()
    .optional(),
  repartidor_nombre: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre del repartidor."),
  notas_entrega: z
    .string()
    .trim()
    .max(500, "Las notas de entrega no pueden superar los 500 caracteres.")
    .nullable()
    .optional(),
  ubicacion_gps: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      accuracy: z.number().nonnegative().nullable().optional(),
    })
    .nullable()
    .optional(),
});

// Decodifica data URL o base64 puro y valida integridad del PNG
function decodificarYValidarFirmaPng(firmaBase64: string): Buffer | null {
  const prefijoMatch = /^data:image\/png;base64,(.+)$/i.exec(firmaBase64);
  const rawBase64 = prefijoMatch?.[1] ?? firmaBase64;

  // Validar caracteres base64 válidos
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(rawBase64)) {
    return null;
  }

  const buffer = Buffer.from(rawBase64, "base64");

  if (
    buffer.length < MIN_SIGNATURE_BYTES ||
    buffer.length > MAX_SIGNATURE_BYTES
  ) {
    return null;
  }

  // Verificar firma mágica PNG y chunk IHDR con dimensiones reales
  if (!buffer.subarray(0, 8).equals(PNG_MAGIC_BYTES)) {
    return null;
  }

  if (buffer.length < 24) {
    return null;
  }

  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width < 50 || height < 30 || width > 4000 || height > 4000) {
    return null;
  }

  return buffer;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const autenticado = await tieneSesionPinValida();
    if (!autenticado) {
      return NextResponse.json(
        { error: "Sesión expirada o inválida. Volvé a ingresar con tu PIN." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const idParsed = uuidSchema.safeParse(id);
    if (!idParsed.success) {
      return NextResponse.json(
        { error: "El identificador del envío no es válido." },
        { status: 400 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = entregarSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Faltan datos obligatorios para registrar la entrega.",
        },
        { status: 400 }
      );
    }

    const firmaBuffer = decodificarYValidarFirmaPng(parsed.data.firma_base64);
    if (!firmaBuffer) {
      return NextResponse.json(
        {
          error:
            "La firma PNG no es válida o está en blanco. Pedile al cliente que firme nuevamente.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseEnviosClient();

    // Verificamos que el envío exista y aún esté pendiente
    const { data: envioActual, error: selectError } = await supabase
      .from("envios")
      .select("id, movimiento_id, estado")
      .eq("id", idParsed.data)
      .maybeSingle();

    if (selectError) {
      return NextResponse.json(
        { error: `Error al buscar el envío: ${selectError.message}` },
        { status: 500 }
      );
    }

    if (!envioActual) {
      return NextResponse.json(
        { error: "El envío no existe." },
        { status: 404 }
      );
    }

    if (envioActual.estado === "entregado") {
      return NextResponse.json(
        { error: "Este envío ya fue registrado como entregado anteriormente." },
        { status: 409 }
      );
    }

    // Subimos la firma PNG al bucket privado `envios-firmas`
    const firmaPath = `${envioActual.movimiento_id}/${envioActual.id}-${Date.now()}.png`;
    const { error: uploadError } = await supabase.storage
      .from(ENVIOS_FIRMAS_BUCKET)
      .upload(firmaPath, firmaBuffer, {
        contentType: "image/png",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `No se pudo guardar la firma en Storage: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const ahoraIso = new Date().toISOString();
    const { data: actualizado, error: updateError } = await supabase
      .from("envios")
      .update({
        estado: "entregado",
        entregado_at: ahoraIso,
        recibido_por_nombre: parsed.data.recibido_por_nombre,
        recibido_por_dni: parsed.data.recibido_por_dni || null,
        repartidor_nombre: parsed.data.repartidor_nombre,
        notas_entrega: parsed.data.notas_entrega || null,
        firma_path: firmaPath,
        ubicacion_gps: parsed.data.ubicacion_gps ?? null,
      })
      .eq("id", idParsed.data)
      .eq("estado", "pendiente")
      .select("*")
      .single();

    if (updateError || !actualizado) {
      // Limpieza preventiva si el update falla tras subir la firma
      await supabase.storage.from(ENVIOS_FIRMAS_BUCKET).remove([firmaPath]);
      return NextResponse.json(
        {
          error:
            updateError?.message ??
            "No se pudo completar el registro de entrega.",
        },
        { status: 500 }
      );
    }

    const envioRecord = actualizado as EnvioRecord;
    const firmaUrl = await crearUrlFirmadaFirma(firmaPath);

    return NextResponse.json({
      envio: { ...envioRecord, firma_url: firmaUrl } satisfies EnvioConFirma,
    });
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error interno al registrar la entrega.";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }
}
