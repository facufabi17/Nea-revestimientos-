"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  Printer,
  X,
} from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";
import type { EnvioConFirma } from "@/types/envios";

// Modal de comprobante oficial de entrega con firma del cliente e impresión / PDF.

interface ComprobanteEntregaModalProps {
  envio: EnvioConFirma;
  onClose: () => void;
}

function formatearFechaHoraArgentina(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatearFechaSimple(fechaIso: string): string {
  const partes = fechaIso.slice(0, 10).split("-");
  if (partes.length !== 3) return fechaIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function ComprobanteEntregaModal({
  envio,
  onClose,
}: ComprobanteEntregaModalProps) {
  const [detalle, setDetalle] = useState<EnvioConFirma>(envio);
  const [cargandoFirma, setCargandoFirma] = useState(
    Boolean(envio.firma_path && !envio.firma_url)
  );

  // Si falta la URL firmada temporal de Supabase Storage, la pedimos fresca al backend
  useEffect(() => {
    if (!envio.firma_path || envio.firma_url) return;

    let cancelado = false;

    fetch(`/api/envios?id=${encodeURIComponent(envio.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { envio?: EnvioConFirma } | null) => {
        if (!cancelado && data?.envio) {
          setDetalle(data.envio);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelado) setCargandoFirma(false);
      });

    return () => {
      cancelado = true;
    };
  }, [envio]);

  const gpsMapsUrl = detalle.ubicacion_gps
    ? `https://www.google.com/maps/search/?api=1&query=${detalle.ubicacion_gps.lat},${detalle.ubicacion_gps.lng}`
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Comprobante de entrega ${detalle.comprobante}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4 print:static print:block print:bg-white print:p-0"
    >
      <div className="flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl print:max-h-none print:max-w-none print:rounded-none print:shadow-none">
        {/* Barra superior de acciones (oculta al imprimir) */}
        <div className="no-print flex items-center justify-between gap-3 bg-brand-charcoal px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 text-emerald-400"
              aria-hidden="true"
            />
            <span className="font-display text-base font-medium">
              Comprobante de entrega
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-cyan px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-cyan-hover"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar comprobante"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Documento imprimible */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7 print:overflow-visible print:p-4">
          {/* Membrete */}
          <div className="flex items-center justify-between gap-4 border-b border-brand-border pb-4">
            <div className="flex items-center gap-3">
              <NeaLogo variant="circle" size={46} />
              <div>
                <h2 className="font-display text-lg font-semibold text-brand-ink">
                  NEA Revestimientos S.R.L.
                </h2>
                <p className="text-xs text-zinc-500">
                  Constancia de entrega de mercadería
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Entregado
            </span>
          </div>

          {/* Datos del comprobante y cliente */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-brand-border bg-brand-stone/70 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Comprobante
              </p>
              <p className="mt-0.5 font-semibold text-brand-ink">
                {detalle.comprobante}
              </p>
              <p className="text-xs text-zinc-500">
                Emisión: {formatearFechaSimple(detalle.fecha_emision)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Fecha y hora de entrega
              </p>
              <p className="mt-0.5 font-semibold text-brand-ink">
                {formatearFechaHoraArgentina(detalle.entregado_at)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Cliente
              </p>
              <p className="mt-0.5 font-medium text-brand-ink">
                {detalle.cliente_nombre}
              </p>
              {detalle.contacto_nombre && (
                <p className="text-xs text-zinc-500">
                  Contacto: {detalle.contacto_nombre}
                </p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Dirección de entrega
              </p>
              <p className="mt-0.5 font-medium text-brand-ink">
                {detalle.direccion}
                {detalle.localidad ? `, ${detalle.localidad}` : ""}
              </p>
              {detalle.telefono && (
                <p className="text-xs text-zinc-500">Tel: {detalle.telefono}</p>
              )}
            </div>
            {(detalle.costo_envio !== null || detalle.estado_pago) && (
              <div className="border-t border-brand-border pt-3 sm:col-span-2">
                <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                  Envío / Pago
                </p>
                <p className="mt-0.5 font-semibold text-brand-ink">
                  {detalle.estado_pago === "paga_en_domicilio"
                    ? "Paga en domicilio"
                    : detalle.estado_pago === "pagado"
                      ? "Pagado"
                      : detalle.estado_pago === "sin_cargo"
                        ? "Sin cargo"
                        : "Presupuesto de envío"}
                  {detalle.costo_envio !== null && (
                    <span className="ml-2 font-mono">
                      (
                      {new Intl.NumberFormat("es-AR", {
                        style: "currency",
                        currency: "ARS",
                        maximumFractionDigits:
                          Number(detalle.costo_envio) % 1 === 0 ? 0 : 2,
                      }).format(Number(detalle.costo_envio))}
                      )
                    </span>
                  )}
                </p>
                {detalle.pago_notas && (
                  <p className="text-xs text-zinc-500">{detalle.pago_notas}</p>
                )}
              </div>
            )}
          </div>

          {/* Mercadería entregada */}
          <div>
            <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold tracking-wider text-brand-ink uppercase">
              <Package className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
              <span>Mercadería entregada</span>
            </h3>
            {detalle.items && detalle.items.length > 0 ? (
              <ul className="mt-2 divide-y divide-brand-border rounded-xl border border-brand-border bg-white">
                {detalle.items.map((item, idx) => (
                  <li
                    key={`${item.codigo ?? item.nombre}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-brand-ink">{item.nombre}</p>
                      {item.codigo && (
                        <p className="font-mono text-[11px] text-zinc-500">
                          Cód. {item.codigo}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg bg-brand-stone px-2.5 py-1 font-mono text-xs font-semibold text-brand-ink">
                      {item.cantidad}
                      {item.unidad ? ` ${item.unidad}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl border border-brand-border bg-white px-4 py-3 text-xs text-zinc-500">
                Sin detalle de ítems registrado.
              </p>
            )}
          </div>

          {/* Datos de conformidad */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-brand-border bg-white p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Recibido por
              </p>
              <p className="mt-0.5 font-semibold text-brand-ink">
                {detalle.recibido_por_nombre ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                DNI
              </p>
              <p className="mt-0.5 font-medium text-brand-ink">
                {detalle.recibido_por_dni || "No informado"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Repartidor
              </p>
              <p className="mt-0.5 font-medium text-brand-ink">
                {detalle.repartidor_nombre ?? "—"}
              </p>
            </div>

            {detalle.notas_entrega && (
              <div className="border-t border-brand-border pt-3 sm:col-span-3">
                <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                  Observaciones de entrega
                </p>
                <p className="mt-0.5 text-sm text-zinc-700">
                  {detalle.notas_entrega}
                </p>
              </div>
            )}

            {gpsMapsUrl && detalle.ubicacion_gps && (
              <div className="border-t border-brand-border pt-3 sm:col-span-3">
                <a
                  href={gpsMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-cyan hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Ubicación GPS registrada ({detalle.ubicacion_gps.lat},{" "}
                    {detalle.ubicacion_gps.lng})
                  </span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          {/* Firma de conformidad */}
          <div className="rounded-xl border border-brand-border bg-white p-4">
            <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              Firma de conformidad del cliente
            </p>
            <div className="mt-2 flex min-h-[160px] items-center justify-center rounded-lg border border-brand-border bg-white p-2">
              {cargandoFirma ? (
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Loader2
                    className="h-4 w-4 animate-spin text-brand-cyan"
                    aria-hidden="true"
                  />
                  <span>Cargando firma...</span>
                </div>
              ) : detalle.firma_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={detalle.firma_url}
                  alt="Firma de conformidad del cliente"
                  className="max-h-48 w-auto object-contain"
                />
              ) : (
                <p className="text-xs text-zinc-400">
                  No se pudo cargar la imagen de la firma.
                </p>
              )}
            </div>
          </div>

          {/* Botón inferior de cierre solo en pantalla */}
          <div className="no-print flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-cyan px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-cyan-hover"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Imprimir / Guardar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-charcoal transition-colors hover:bg-brand-stone"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
