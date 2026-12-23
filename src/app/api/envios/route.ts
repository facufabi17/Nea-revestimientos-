import { NextResponse } from "next/server";
import { z } from "zod";
import { verificarAccesoLecturaEnvios } from "@/lib/envios-auth";
import {
  crearUrlFirmadaFirma,
  getSupabaseEnviosClient,
} from "@/lib/supabase-envios";
import type { EnvioConFirma, EnvioRecord } from "@/types/envios";

// Listado y búsqueda de envíos sincronizados (/api/envios)
// Accesible con cookie de sesión PIN válida O con Authorization: Bearer <ENVIOS_SYNC_SECRET>

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  estado: z.enum(["pendiente", "entregado", "todos"]).default("todos"),
  q: z.string().trim().max(120).optional(),
  id: z.string().uuid().optional(),
  incluir_firma: z.enum(["1", "true", "0", "false"]).optional(),
});

// Normaliza texto para coincidencias sin distinguir tildes ni mayúsculas
function normalizarBusqueda(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function coincideBusqueda(envio: EnvioRecord, terminoNormalizado: string): boolean {
  const campos = [
    envio.comprobante,
    envio.cliente_nombre,
    envio.contacto_nombre ?? "",
    envio.direccion,
    envio.localidad ?? "",
    envio.telefono ?? "",
    envio.horario_notas ?? "",
    envio.recibido_por_nombre ?? "",
    envio.repartidor_nombre ?? "",
    String(envio.movimiento_id),
  ];

  return campos.some((campo) =>
    normalizarBusqueda(campo).includes(terminoNormalizado)
  );
}

export async function GET(request: Request) {
  try {
    const modoAcceso = await verificarAccesoLecturaEnvios(request);
    if (!modoAcceso) {
      return NextResponse.json(
        { error: "No autorizado. Iniciá sesión con tu PIN." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      estado: searchParams.get("estado") ?? "todos",
      q: searchParams.get("q") ?? undefined,
      id: searchParams.get("id") ?? undefined,
      incluir_firma: searchParams.get("incluir_firma") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Parámetros de consulta inválidos.",
        },
        { status: 400 }
      );
    }

    const { estado, q, id, incluir_firma } = parsed.data;
    const supabase = getSupabaseEnviosClient();

    // Si se pide el detalle de un envío específico por UUID, incluir URL firmada de la firma
    if (id) {
      const { data, error } = await supabase
        .from("envios")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: `Error al consultar el envío: ${error.message}` },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Envío no encontrado." },
          { status: 404 }
        );
      }

      const envio = data as EnvioRecord;
      const firmaUrl = envio.firma_path
        ? await crearUrlFirmadaFirma(envio.firma_path)
        : null;

      return NextResponse.json({
        envio: { ...envio, firma_url: firmaUrl } satisfies EnvioConFirma,
      });
    }

    // Consultamos todos los registros para calcular contadores precisos y filtrar con soporte de tildes
    const { data, error } = await supabase
      .from("envios")
      .select("*")
      .order("fecha_emision", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      return NextResponse.json(
        { error: `Error al consultar envíos en Supabase: ${error.message}` },
        { status: 500 }
      );
    }

    const todos = (data ?? []) as EnvioRecord[];
    const termino = q ? normalizarBusqueda(q) : "";
    const filtradosPorTexto = termino
      ? todos.filter((e) => coincideBusqueda(e, termino))
      : todos;

    const pendientesCount = filtradosPorTexto.filter(
      (e) => e.estado === "pendiente"
    ).length;
    const entregadosCount = filtradosPorTexto.filter(
      (e) => e.estado === "entregado"
    ).length;

    let resultado =
      estado === "todos"
        ? filtradosPorTexto
        : filtradosPorTexto.filter((e) => e.estado === estado);

    // En la vista de entregados ordenamos por fecha de entrega más reciente primero
    if (estado === "entregado") {
      resultado = [...resultado].sort((a, b) => {
        const fechaA = a.entregado_at ?? a.updated_at;
        const fechaB = b.entregado_at ?? b.updated_at;
        return fechaB.localeCompare(fechaA);
      });
    }

    // Generamos URLs firmadas temporales para firmas cuando corresponde
    const debeFirmarUrls =
      incluir_firma === "1" ||
      incluir_firma === "true" ||
      (modoAcceso === "session" && estado === "entregado");

    let enviosConFirma: EnvioConFirma[] = resultado;

    if (debeFirmarUrls) {
      enviosConFirma = await Promise.all(
        resultado.map(async (envio) => {
          if (!envio.firma_path) {
            return { ...envio, firma_url: null };
          }
          const firmaUrl = await crearUrlFirmadaFirma(envio.firma_path);
          return { ...envio, firma_url: firmaUrl };
        })
      );
    }

    return NextResponse.json({
      envios: enviosConFirma,
      contadores: {
        pendientes: pendientesCount,
        entregados: entregadosCount,
      },
    });
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error interno al obtener los envíos.";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }
}
