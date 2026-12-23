"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  PenTool,
  Phone,
  RefreshCw,
  Search,
  Truck,
  User,
  X,
} from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";
import { ComprobanteEntregaModal } from "@/components/envios/ComprobanteEntregaModal";
import { RegistrarEntregaModal } from "@/components/envios/RegistrarEntregaModal";
import type {
  EnvioConFirma,
  EnvioEstado,
  EnviosListResponse,
} from "@/types/envios";

// Aplicación PWA mobile-first para repartidores y oficina de NEA Revestimientos (/envios).

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface EnviosAppProps {
  initialAuthenticated: boolean;
}

function formatearFechaCorta(fechaIso: string): string {
  const partes = fechaIso.slice(0, 10).split("-");
  if (partes.length !== 3) return fechaIso;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatearHoraEntrega(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Normaliza números argentinos comunes para abrir chat directo de WhatsApp
function construirUrlWhatsAppCliente(telefono: string): string {
  let digitos = telefono.replace(/\D/g, "");
  if (digitos.startsWith("0")) {
    digitos = digitos.slice(1);
  }
  if (!digitos.startsWith("54") && digitos.length >= 10 && digitos.length <= 11) {
    digitos = `549${digitos}`;
  }
  return `https://wa.me/${digitos}`;
}

function construirUrlMaps(direccion: string, localidad: string | null): string {
  const consulta = [direccion, localidad, "Chaco, Argentina"]
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

function formatearMonedaArs(monto: number | null | undefined): string | null {
  if (monto === null || monto === undefined || !Number.isFinite(Number(monto))) {
    return null;
  }
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: Number(monto) % 1 === 0 ? 0 : 2,
  }).format(Number(monto));
}

export function EnviosApp({ initialAuthenticated }: EnviosAppProps) {
  const [autenticado, setAutenticado] = useState(initialAuthenticated);
  const [pin, setPin] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<EnvioEstado>("pendiente");
  const [busqueda, setBusqueda] = useState("");
  const [envios, setEnvios] = useState<EnvioConFirma[]>([]);
  const [contadores, setContadores] = useState({ pendientes: 0, entregados: 0 });
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [envioParaFirmar, setEnvioParaFirmar] = useState<EnvioConFirma | null>(
    null
  );
  const [envioComprobante, setEnvioComprobante] =
    useState<EnvioConFirma | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  // Registro del Service Worker exclusivo de /envios y captura del evento de instalación PWA
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/envios-sw.js", { scope: "/envios" })
        .catch(() => undefined);
    }

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    }

    function onAppInstalled() {
      setInstallPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const cargarEnvios = useCallback(
    async (estadoActual: EnvioEstado, terminoBusqueda: string) => {
      setCargando(true);
      setErrorCarga(null);

      try {
        const params = new URLSearchParams({ estado: estadoActual });
        if (terminoBusqueda.trim()) {
          params.set("q", terminoBusqueda.trim());
        }

        const res = await fetch(`/api/envios?${params.toString()}`, {
          cache: "no-store",
        });

        if (res.status === 401) {
          setAutenticado(false);
          setEnvios([]);
          return;
        }

        const payload = (await res.json().catch(() => ({}))) as Partial<
          EnviosListResponse & { error: string }
        >;

        if (!res.ok) {
          setErrorCarga(
            payload.error ?? "No se pudieron cargar los envíos."
          );
          return;
        }

        setEnvios(payload.envios ?? []);
        if (payload.contadores) {
          setContadores(payload.contadores);
        }
      } catch {
        setErrorCarga(
          "Sin conexión con el servidor. Tocá Actualizar para reintentar."
        );
      } finally {
        setCargando(false);
      }
    },
    []
  );

  // Recarga automática al autenticarse, cambiar de pestaña o escribir en el buscador
  useEffect(() => {
    if (!autenticado) return;
    const delay = busqueda.trim() ? 220 : 0;
    const timer = window.setTimeout(() => {
      void cargarEnvios(tab, busqueda);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [autenticado, tab, busqueda, cargarEnvios]);

  async function handleInstalarPwa() {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
      }
    } catch {
      setInstallPrompt(null);
    }
  }

  async function handleLoginPin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);

    if (!pin.trim()) {
      setAuthError("Ingresá el PIN numérico de acceso.");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch("/api/envios/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin.trim() }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setAuthError(payload.error ?? "PIN incorrecto.");
        setAuthLoading(false);
        return;
      }

      setPin("");
      setAutenticado(true);
    } catch {
      setAuthError("Error de red al verificar el PIN.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/envios/auth", { method: "DELETE" });
    } finally {
      setAutenticado(false);
      setEnvios([]);
      setContadores({ pendientes: 0, entregados: 0 });
      setEnvioParaFirmar(null);
      setEnvioComprobante(null);
    }
  }

  function handleEntregaRegistrada(envioActualizado: EnvioConFirma) {
    setEnvioParaFirmar(null);
    setEnvioComprobante(envioActualizado);
    void cargarEnvios(tab, busqueda);
  }

  // ===========================================================================
  // PANTALLA DE INGRESO POR PIN
  // ===========================================================================
  if (!autenticado) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-brand-stone px-4 py-8">
        <div className="w-full max-w-sm rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <NeaLogo variant="circle" size={72} />
            <h1 className="mt-4 font-display text-2xl font-semibold text-brand-ink">
              NEA Envíos
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Acceso exclusivo para reparto y logística
            </p>
          </div>

          <form onSubmit={handleLoginPin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="envios-pin"
                className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-600 uppercase"
              >
                <Lock className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                <span>PIN de acceso</span>
              </label>
              <input
                id="envios-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                disabled={authLoading}
                className="mt-2 h-14 w-full rounded-xl border border-brand-border bg-brand-stone/50 px-4 text-center font-mono text-2xl tracking-[0.4em] text-brand-ink outline-none focus:border-brand-cyan focus:bg-white focus:ring-2 focus:ring-brand-cyan/20"
              />
            </div>

            {authError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-center text-xs font-medium text-red-700"
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-cyan px-4 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-cyan-hover disabled:opacity-60"
            >
              {authLoading ? (
                <>
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Verificando...</span>
                </>
              ) : (
                <span>Ingresar</span>
              )}
            </button>
          </form>

          {installPrompt && (
            <button
              type="button"
              onClick={handleInstalarPwa}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-stone/70 px-4 text-xs font-semibold text-brand-charcoal transition-colors hover:border-brand-cyan hover:text-brand-cyan"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Instalar app en el teléfono</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // PANEL PRINCIPAL MOBILE-FIRST DE REPARTOS
  // ===========================================================================
  return (
    <div className="min-h-screen bg-brand-stone pb-10">
      {/* Encabezado sticky compacto */}
      <header className="no-print sticky top-0 z-30 border-b border-black/15 bg-brand-charcoal text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-cyan text-white">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold leading-tight">
                NEA Envíos
              </h1>
              <p className="text-[11px] text-zinc-300">
                Reparto NEA Revestimientos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstalarPwa}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-cyan px-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-cyan-hover"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xs:inline sm:inline">Instalar app</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void cargarEnvios(tab, busqueda)}
              disabled={cargando}
              title="Actualizar lista"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-zinc-200 transition-colors hover:bg-red-500/80 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal (oculto al imprimir comprobante) */}
      <main className="no-print mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Pestañas Pendientes / Entregados */}
        <div
          className="grid grid-cols-2 gap-2 rounded-xl border border-brand-border bg-white p-1.5 shadow-xs"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pendiente"}
            onClick={() => setTab("pendiente")}
            className={[
              "flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all",
              tab === "pendiente"
                ? "bg-brand-charcoal text-white shadow-xs"
                : "text-zinc-600 hover:bg-brand-stone",
            ].join(" ")}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Pendientes ({contadores.pendientes})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "entregado"}
            onClick={() => setTab("entregado")}
            className={[
              "flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all",
              tab === "entregado"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-zinc-600 hover:bg-brand-stone",
            ].join(" ")}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Entregados ({contadores.entregados})</span>
          </button>
        </div>

        {/* Buscador rápido */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar cliente, dirección o comprobante..."
            aria-label="Buscar envíos"
            className="h-12 w-full rounded-xl border border-brand-border bg-white pr-10 pl-10 text-base text-brand-ink shadow-xs outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda("")}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-brand-stone hover:text-brand-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Error de red / configuración */}
        {errorCarga && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {errorCarga}
          </div>
        )}

        {/* Estado cargando inicial */}
        {cargando && envios.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-brand-border bg-white py-14 text-zinc-500">
            <Loader2
              className="h-7 w-7 animate-spin text-brand-cyan"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium">Cargando envíos...</p>
          </div>
        ) : envios.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-brand-border bg-white px-6 py-14 text-center">
            <Package className="h-10 w-10 text-zinc-300" aria-hidden="true" />
            <p className="mt-3 font-display text-lg font-medium text-brand-ink">
              {busqueda.trim()
                ? "Sin resultados para tu búsqueda"
                : tab === "pendiente"
                  ? "No hay envíos pendientes"
                  : "Todavía no hay envíos entregados"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {busqueda.trim()
                ? "Probá con otro nombre, dirección o número de factura."
                : "Tocá Actualizar arriba para consultar nuevos envíos."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {envios.map((envio) => {
              const esPendiente = envio.estado === "pendiente";
              const mapsUrl = construirUrlMaps(envio.direccion, envio.localidad);

              return (
                <article
                  key={envio.id}
                  className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-xs"
                >
                  {/* Cabecera de tarjeta: comprobante + fecha + estado */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border bg-brand-stone/60 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold text-brand-ink">
                        {envio.comprobante}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Fecha: {formatearFechaCorta(envio.fecha_emision)}
                      </p>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase",
                        esPendiente
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800",
                      ].join(" ")}
                    >
                      {esPendiente ? "Pendiente" : "Entregado"}
                    </span>
                  </div>

                  {/* Cuerpo de datos */}
                  <div className="space-y-3.5 px-4 py-4">
                    {/* Cliente y contacto */}
                    <div>
                      <h2 className="font-display text-lg font-semibold leading-snug text-brand-ink">
                        {envio.cliente_nombre}
                      </h2>
                      {envio.contacto_nombre && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-600">
                          <User
                            className="h-3.5 w-3.5 text-zinc-400"
                            aria-hidden="true"
                          />
                          <span>Contacto: {envio.contacto_nombre}</span>
                        </p>
                      )}
                    </div>

                    {/* Dirección + Abrir en Maps */}
                    <div className="rounded-xl border border-brand-border bg-brand-stone/50 p-3">
                      <div className="flex items-start gap-2">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-brand-ink">
                            {envio.direccion}
                          </p>
                          {envio.localidad && (
                            <p className="text-xs text-zinc-500">
                              {envio.localidad}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-border bg-white px-3 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-cyan hover:text-brand-cyan"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Abrir en Maps</span>
                        </a>

                        {envio.telefono && (
                          <>
                            <a
                              href={`tel:${envio.telefono.replace(/[^\d+]/g, "")}`}
                              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-brand-border bg-white px-3 text-xs font-semibold text-brand-ink transition-colors hover:border-brand-charcoal"
                            >
                              <Phone
                                className="h-3.5 w-3.5 text-brand-charcoal"
                                aria-hidden="true"
                              />
                              <span>Llamar</span>
                            </a>
                            <a
                              href={construirUrlWhatsAppCliente(envio.telefono)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>WhatsApp</span>
                            </a>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Costo / presupuesto del envío y estado de pago */}
                    {(envio.costo_envio !== null || envio.estado_pago) && (() => {
                      const montoFormateado = formatearMonedaArs(
                        envio.costo_envio
                      );
                      const cobraEnDomicilio =
                        envio.estado_pago === "paga_en_domicilio";
                      const estaPagado = envio.estado_pago === "pagado";
                      const esSinCargo = envio.estado_pago === "sin_cargo";

                      return (
                        <div
                          className={[
                            "rounded-xl border px-3.5 py-2.5 text-xs",
                            cobraEnDomicilio
                              ? "border-amber-300 bg-amber-50 text-amber-950"
                              : estaPagado
                                ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                                : "border-brand-border bg-brand-stone/70 text-brand-ink",
                          ].join(" ")}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold">
                              <Banknote
                                className={[
                                  "h-4 w-4 shrink-0",
                                  cobraEnDomicilio
                                    ? "text-amber-600"
                                    : estaPagado
                                      ? "text-emerald-600"
                                      : "text-brand-cyan",
                                ].join(" ")}
                                aria-hidden="true"
                              />
                              <span>
                                {cobraEnDomicilio
                                  ? "Cobrar en domicilio"
                                  : estaPagado
                                    ? "Envío pagado"
                                    : esSinCargo
                                      ? "Envío sin cargo"
                                      : "Presupuesto de envío"}
                              </span>
                            </div>

                            {montoFormateado && (
                              <span
                                className={[
                                  "font-mono text-sm font-bold",
                                  cobraEnDomicilio
                                    ? "text-amber-900"
                                    : estaPagado
                                      ? "text-emerald-800"
                                      : "text-brand-ink",
                                ].join(" ")}
                              >
                                {montoFormateado}
                              </span>
                            )}
                          </div>

                          {envio.pago_notas && (
                            <p className="mt-1 text-[11px] opacity-85">
                              {envio.pago_notas}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* Horario / notas destacadas */}
                    {envio.horario_notas && (
                      <div className="rounded-xl border-l-4 border-brand-cyan bg-brand-cyan-soft/80 px-3.5 py-2.5 text-xs text-brand-ink">
                        <p className="font-semibold text-brand-charcoal">
                          Horario / Notas:
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          {envio.horario_notas}
                        </p>
                      </div>
                    )}

                    {/* Mercadería a entregar */}
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                        <Package
                          className="h-3.5 w-3.5 text-brand-cyan"
                          aria-hidden="true"
                        />
                        <span>Mercadería ({envio.items?.length ?? 0})</span>
                      </p>

                      {envio.items && envio.items.length > 0 ? (
                        <ul className="mt-1.5 divide-y divide-brand-border rounded-xl border border-brand-border">
                          {envio.items.map((item, idx) => (
                            <li
                              key={`${item.codigo ?? item.nombre}-${idx}`}
                              className="flex items-center justify-between gap-3 px-3 py-2 text-xs sm:text-sm"
                            >
                              <span className="min-w-0 font-medium text-brand-ink">
                                {item.nombre}
                              </span>
                              <span className="shrink-0 rounded-md bg-brand-stone px-2 py-0.5 font-mono text-xs font-semibold text-brand-charcoal">
                                {item.cantidad}
                                {item.unidad ? ` ${item.unidad}` : ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-zinc-400">
                          Sin ítems detallados.
                        </p>
                      )}
                    </div>

                    {/* Acción principal según estado */}
                    {esPendiente ? (
                      <button
                        type="button"
                        onClick={() => setEnvioParaFirmar(envio)}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-cyan px-4 text-base font-semibold text-white shadow-xs transition-colors hover:bg-brand-cyan-hover active:scale-[0.99]"
                      >
                        <PenTool className="h-4 w-4" aria-hidden="true" />
                        <span>Registrar entrega y firmar</span>
                      </button>
                    ) : (
                      <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                          <span className="font-semibold">
                            Recibió: {envio.recibido_por_nombre ?? "—"}
                          </span>
                          <span className="font-mono text-[11px] text-emerald-700">
                            {formatearHoraEntrega(envio.entregado_at)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEnvioComprobante(envio)}
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-white px-4 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-700 hover:text-white"
                        >
                          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                          <span>Ver comprobante</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de firma y registro de entrega */}
      {envioParaFirmar && (
        <RegistrarEntregaModal
          envio={envioParaFirmar}
          onClose={() => setEnvioParaFirmar(null)}
          onSuccess={handleEntregaRegistrada}
        />
      )}

      {/* Modal de comprobante con firma e impresión PDF */}
      {envioComprobante && (
        <ComprobanteEntregaModal
          envio={envioComprobante}
          onClose={() => setEnvioComprobante(null)}
        />
      )}
    </div>
  );
}
