import { NextResponse } from "next/server";
import { z } from "zod";
import { verificarSyncBearer } from "@/lib/envios-auth";
import { getSupabaseEnviosClient } from "@/lib/supabase-envios";

// Sincronización idempotente de envíos desde Tango Factura / automatizaciones.
// Protegido EXCLUSIVAMENTE por header Authorization: Bearer <ENVIOS_SYNC_SECRET>.
// Regla crítica: jamás modifica ni sobreescribe un envío que ya esté en estado 'entregado'.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const envioItemSchema = z.object({
  codigo: z.string().trim().nullable().optional(),
  nombre: z.string().trim().min(1, "El nombre del ítem es obligatorio."),
  cantidad: z.coerce.number().positive("La cantidad debe ser mayor a 0."),
  unidad: z.string().trim().nullable().optional(),
});

// Normaliza fechas YYYY-MM-DD o ISO completo (YYYY-MM-DDTHH:mm:ss) al formato `date` de PostgreSQL
const fechaEmisionSchema = z
  .string()
  .trim()
  .refine((val) => /^\d{4}-\d{2}-\d{2}/.test(val), {
    message: "fecha_emision debe iniciar con YYYY-MM-DD.",
  })
  .transform((val) => val.slice(0, 10));

const envioUpsertSchema = z.object({
  movimiento_id: z.coerce
    .number()
    .int("movimiento_id debe ser un entero.")
    .positive("movimiento_id debe ser positivo."),
  comprobante: z.string().trim().min(1, "comprobante es obligatorio."),
  fecha_emision: fechaEmisionSchema,
  cliente_nombre: z.string().trim().min(1, "cliente_nombre es obligatorio."),
  contacto_nombre: z.string().trim().nullable().optional(),
  direccion: z.string().trim().min(1, "direccion es obligatoria."),
  localidad: z.string().trim().nullable().optional(),
  telefono: z.string().trim().nullable().optional(),
  horario_notas: z.string().trim().nullable().optional(),
  descripcion_cruda: z.string().trim().nullable().optional(),
  costo_envio: z.coerce.number().nonnegative().nullable().optional(),
  estado_pago: z
    .enum(["pagado", "paga_en_domicilio", "sin_cargo"])
    .nullable()
    .optional(),
  pago_notas: z.string().trim().max(250).nullable().optional(),
  items: z.array(envioItemSchema).default([]),
});

const upsertPayloadSchema = z.object({
  envios: z
    .array(envioUpsertSchema)
    .min(1, "Enviá al menos un envío en el arreglo `envios`.")
    .max(200, "Máximo 200 envíos por petición."),
});

export async function POST(request: Request) {
  try {
    if (!verificarSyncBearer(request.headers.get("authorization"))) {
      return NextResponse.json(
        { error: "No autorizado. Se requiere Bearer ENVIOS_SYNC_SECRET válido." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = upsertPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Payload de envíos inválido.",
          detalles: parsed.error.issues.map((issue) => ({
            ruta: issue.path.join("."),
            mensaje: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    // Deduplicamos por movimiento_id dentro del mismo payload conservando la última aparición
    const mapaEntrantes = new Map<
      number,
      z.infer<typeof envioUpsertSchema>
    >();
    for (const item of parsed.data.envios) {
      mapaEntrantes.set(item.movimiento_id, item);
    }
    const enviosUnicos = Array.from(mapaEntrantes.values());
    const movimientoIds = enviosUnicos.map((e) => e.movimiento_id);

    const supabase = getSupabaseEnviosClient();

    // Consultamos los envíos ya existentes en Supabase para decidir insertar, actualizar u omitir
    const { data: existentesData, error: fetchError } = await supabase
      .from("envios")
      .select("id, movimiento_id, estado")
      .in("movimiento_id", movimientoIds);

    if (fetchError) {
      return NextResponse.json(
        { error: `Error al consultar envíos existentes: ${fetchError.message}` },
        { status: 500 }
      );
    }

    const existentesPorMovimiento = new Map<
      number,
      { id: string; estado: string }
    >();
    for (const row of existentesData ?? []) {
      existentesPorMovimiento.set(Number(row.movimiento_id), {
        id: String(row.id),
        estado: String(row.estado),
      });
    }

    let insertados = 0;
    let actualizados = 0;
    let omitidosEntregados = 0;

    const paraInsertar: Array<Record<string, unknown>> = [];
    const paraActualizar: Array<{
      id: string;
      datos: Record<string, unknown>;
    }> = [];

    for (const envio of enviosUnicos) {
      const existente = existentesPorMovimiento.get(envio.movimiento_id);

      const camposComunes = {
        comprobante: envio.comprobante,
        fecha_emision: envio.fecha_emision,
        cliente_nombre: envio.cliente_nombre,
        contacto_nombre: envio.contacto_nombre ?? null,
        direccion: envio.direccion,
        localidad: envio.localidad ?? null,
        telefono: envio.telefono ?? null,
        horario_notas: envio.horario_notas ?? null,
        descripcion_cruda: envio.descripcion_cruda ?? null,
        costo_envio: envio.costo_envio ?? null,
        estado_pago: envio.estado_pago ?? null,
        pago_notas: envio.pago_notas ?? null,
        items: envio.items,
      };

      if (!existente) {
        paraInsertar.push({
          movimiento_id: envio.movimiento_id,
          ...camposComunes,
          estado: "pendiente",
        });
      } else if (existente.estado === "entregado") {
        // Protección estricta: nunca modificar ni pisar firma de envíos ya entregados
        omitidosEntregados += 1;
      } else {
        paraActualizar.push({
          id: existente.id,
          datos: camposComunes,
        });
      }
    }

    if (paraInsertar.length > 0) {
      const { error: insertError } = await supabase
        .from("envios")
        .insert(paraInsertar);

      if (insertError) {
        return NextResponse.json(
          { error: `Error al insertar envíos: ${insertError.message}` },
          { status: 500 }
        );
      }
      insertados = paraInsertar.length;
    }

    for (const item of paraActualizar) {
      // Condición adicional `.eq("estado", "pendiente")` para evitar condiciones de carrera
      const { data: updatedRows, error: updateError } = await supabase
        .from("envios")
        .update(item.datos)
        .eq("id", item.id)
        .eq("estado", "pendiente")
        .select("id");

      if (updateError) {
        return NextResponse.json(
          { error: `Error al actualizar envío: ${updateError.message}` },
          { status: 500 }
        );
      }

      if (updatedRows && updatedRows.length > 0) {
        actualizados += 1;
      } else {
        omitidosEntregados += 1;
      }
    }

    return NextResponse.json({
      insertados,
      actualizados,
      omitidos_entregados: omitidosEntregados,
    });
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error interno al sincronizar envíos.";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }
}
