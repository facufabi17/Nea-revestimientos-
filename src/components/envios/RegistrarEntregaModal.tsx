"use client";

import { useState } from "react";
import { Banknote, CheckCircle2, Loader2, MapPin, X } from "lucide-react";
import { SignaturePad } from "@/components/envios/SignaturePad";
import type { EnvioConFirma, EnvioUbicacionGps } from "@/types/envios";

// Modal mobile-first para registrar la entrega de un envío con firma táctil.
// No solicita ni captura fotografías de cámara; únicamente firma y datos de recepción.

const REPARTIDOR_STORAGE_KEY = "nea_envios_repartidor_nombre";

interface RegistrarEntregaModalProps {
  envio: EnvioConFirma;
  onClose: () => void;
  onSuccess: (envioActualizado: EnvioConFirma) => void;
}

// Intenta obtener ubicación GPS opcional con timeout breve para no trabar la entrega
function capturarUbicacionOpcional(): Promise<EnvioUbicacionGps | null> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let finalizado = false;
    const timer = window.setTimeout(() => {
      if (!finalizado) {
        finalizado = true;
        resolve(null);
      }
    }, 3500);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (finalizado) return;
        finalizado = true;
        window.clearTimeout(timer);
        resolve({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          accuracy: Number.isFinite(position.coords.accuracy)
            ? Math.round(position.coords.accuracy)
            : null,
        });
      },
      () => {
        if (finalizado) return;
        finalizado = true;
        window.clearTimeout(timer);
        resolve(null);
      },
      {
        enableHighAccuracy: false,
        timeout: 3200,
        maximumAge: 60000,
      }
    );
  });
}

export function RegistrarEntregaModal({
  envio,
  onClose,
  onSuccess,
}: RegistrarEntregaModalProps) {
  const [firmaBase64, setFirmaBase64] = useState<string | null>(null);
  const [recibidoPorNombre, setRecibidoPorNombre] = useState(
    envio.contacto_nombre?.trim() || ""
  );
  const [recibidoPorDni, setRecibidoPorDni] = useState("");
  const [repartidorNombre, setRepartidorNombre] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(REPARTIDOR_STORAGE_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [notasEntrega, setNotasEntrega] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!firmaBase64) {
      setError("Falta la firma del cliente dentro del recuadro.");
      return;
    }

    const receptorLimpio = recibidoPorNombre.trim();
    const repartidorLimpio = repartidorNombre.trim();

    if (receptorLimpio.length < 2) {
      setError("Ingresá el nombre de quien recibe la mercadería.");
      return;
    }

    if (repartidorLimpio.length < 2) {
      setError("Ingresá el nombre del repartidor.");
      return;
    }

    setGuardando(true);

    try {
      // Recordamos el nombre del repartidor para próximas entregas
      try {
        window.localStorage.setItem(REPARTIDOR_STORAGE_KEY, repartidorLimpio);
      } catch {
        // Sin impacto si localStorage falla
      }

      // Captura GPS opcional y silenciosa (nunca bloquea la entrega)
      const ubicacionGps = await capturarUbicacionOpcional();

      const res = await fetch(`/api/envios/${envio.id}/entregar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firma_base64: firmaBase64,
          recibido_por_nombre: receptorLimpio,
          recibido_por_dni: recibidoPorDni.trim() || null,
          repartidor_nombre: repartidorLimpio,
          notas_entrega: notasEntrega.trim() || null,
          ubicacion_gps: ubicacionGps,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        envio?: EnvioConFirma;
        error?: string;
      };

      if (!res.ok || !payload.envio) {
        setError(
          payload.error ?? "No se pudo registrar la entrega. Intentá de nuevo."
        );
        setGuardando(false);
        return;
      }

      onSuccess(payload.envio);
    } catch {
      setError("Error de conexión al guardar la entrega. Verificá internet.");
      setGuardando(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Registrar entrega ${envio.comprobante}`}
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Encabezado */}
        <div className="flex items-center justify-between gap-3 bg-brand-charcoal px-5 py-4 text-white">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-brand-cyan uppercase">
              Confirmación de entrega
            </p>
            <h2 className="truncate font-display text-lg font-medium">
              {envio.cliente_nombre}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar ventana"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido scrolleable */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          {/* Resumen rápido del destino */}
          <div className="rounded-xl border border-brand-border bg-brand-stone px-4 py-3 text-xs">
            <p className="font-semibold text-brand-ink">{envio.comprobante}</p>
            <p className="mt-1 flex items-start gap-1.5 text-zinc-600">
              <MapPin
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-cyan"
                aria-hidden="true"
              />
              <span>
                {envio.direccion}
                {envio.localidad ? ` — ${envio.localidad}` : ""}
              </span>
            </p>
          </div>

          {/* Recordatorio destacado si el repartidor debe cobrar en domicilio */}
          {envio.estado_pago === "paga_en_domicilio" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Banknote
                  className="h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span>Recordatorio: Cobrar en domicilio</span>
              </div>
              {envio.costo_envio !== null && (
                <span className="font-mono text-sm font-bold text-amber-900">
                  {new Intl.NumberFormat("es-AR", {
                    style: "currency",
                    currency: "ARS",
                    maximumFractionDigits:
                      Number(envio.costo_envio) % 1 === 0 ? 0 : 2,
                  }).format(Number(envio.costo_envio))}
                </span>
              )}
            </div>
          )}

          {/* Pad de firma táctil */}
          <SignaturePad
            onSignatureChange={setFirmaBase64}
            disabled={guardando}
          />

          {/* Datos de recepción */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="recibido-por-nombre"
                  className="block text-sm font-semibold text-brand-ink"
                >
                  Nombre de quien recibe *
                </label>
                {envio.cliente_nombre &&
                  recibidoPorNombre !== envio.cliente_nombre && (
                    <button
                      type="button"
                      onClick={() => setRecibidoPorNombre(envio.cliente_nombre)}
                      className="text-xs font-medium text-brand-cyan hover:underline"
                    >
                      Usar cliente
                    </button>
                  )}
              </div>
              <input
                id="recibido-por-nombre"
                type="text"
                required
                autoComplete="name"
                value={recibidoPorNombre}
                onChange={(e) => setRecibidoPorNombre(e.target.value)}
                placeholder="Ej. Juan Pérez"
                disabled={guardando}
                className="mt-1.5 h-12 w-full rounded-xl border border-brand-border bg-white px-3.5 text-base text-brand-ink outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recibido-por-dni"
                  className="block text-sm font-semibold text-brand-ink"
                >
                  DNI{" "}
                  <span className="font-normal text-zinc-400">(opcional)</span>
                </label>
                <input
                  id="recibido-por-dni"
                  type="text"
                  inputMode="numeric"
                  value={recibidoPorDni}
                  onChange={(e) => setRecibidoPorDni(e.target.value)}
                  placeholder="Ej. 35.123.456"
                  disabled={guardando}
                  className="mt-1.5 h-12 w-full rounded-xl border border-brand-border bg-white px-3.5 text-base text-brand-ink outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20"
                />
              </div>

              <div>
                <label
                  htmlFor="repartidor-nombre"
                  className="block text-sm font-semibold text-brand-ink"
                >
                  Repartidor *
                </label>
                <input
                  id="repartidor-nombre"
                  type="text"
                  required
                  value={repartidorNombre}
                  onChange={(e) => setRepartidorNombre(e.target.value)}
                  placeholder="Tu nombre"
                  disabled={guardando}
                  className="mt-1.5 h-12 w-full rounded-xl border border-brand-border bg-white px-3.5 text-base text-brand-ink outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="notas-entrega"
                className="block text-sm font-semibold text-brand-ink"
              >
                Notas de entrega{" "}
                <span className="font-normal text-zinc-400">(opcional)</span>
              </label>
              <textarea
                id="notas-entrega"
                rows={2}
                value={notasEntrega}
                onChange={(e) => setNotasEntrega(e.target.value)}
                placeholder="Ej. Se descargó en depósito lateral sin observaciones."
                disabled={guardando}
                className="mt-1.5 w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-base text-brand-ink outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {/* Acciones inferiores */}
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row-reverse">
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-cyan px-5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-cyan-hover disabled:opacity-60"
            >
              {guardando ? (
                <>
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Guardando entrega...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <span>Confirmar entrega</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-charcoal transition-colors hover:bg-brand-stone disabled:opacity-60"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
