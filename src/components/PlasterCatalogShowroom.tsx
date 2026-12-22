"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Check, Sparkles, X, ZoomIn } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { buildProductWhatsAppUrl, buildWhatsAppUrl } from "@/config/site";
import type { PlasterLine } from "@/types/catalog";

// Showroom interactivo de compra para las 6 líneas oficiales de Premecol Plaster.
// Reglas de UX para que cada línea sea 100% coherente y sin saltos confusos:
// - Dur Color: cada versión (Liso / Labrado) tiene foto propia por color -> al cambiar versión se conserva el mismo color.
// - Forma y RP: vista combinada lado a lado (Relieve de grano + Color elegido) -> al cambiar grano nunca "pisa" el color.
// - Dur Natural: selector directo de los 4 tonos minerales en el panel principal sin duplicar secciones.
// - Paint y Fondo Color: galería de aplicación + paleta de colores al tono.

interface PlasterCatalogShowroomProps {
  lines: PlasterLine[];
}

interface StageItem {
  id: string;
  label: string;
  thumbLabel: string;
  src: string;
  secondarySrc?: string;
  primaryTag?: string;
  secondaryTag?: string;
  contain?: boolean;
}

export function PlasterCatalogShowroom({ lines }: PlasterCatalogShowroomProps) {
  const firstLine = lines[0];
  const initialColorSlug =
    firstLine?.versiones[0]?.colores[0]?.slug ?? "marfil";

  const [activeLineId, setActiveLineId] = useState(
    firstLine?.id ?? "dur-color"
  );
  const [activeVersionId, setActiveVersionId] = useState(
    firstLine?.versiones[0]?.id ?? "liso"
  );
  const [selectedColorSlug, setSelectedColorSlug] =
    useState<string>(initialColorSlug);
  const [selectedStageId, setSelectedStageId] = useState<string>("obra-0");
  const [lightboxSrc, setLightboxSrc] = useState<{
    src: string;
    label: string;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!lightboxSrc) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxSrc(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxSrc]);

  if (!firstLine) return null;

  const activeLine = lines.find((l) => l.id === activeLineId) ?? firstLine;
  const activeVersion =
    activeLine.versiones.find((v) => v.id === activeVersionId) ??
    activeLine.versiones[0];

  if (!activeVersion) return null;

  const activeColor =
    activeVersion.colores.find((c) => c.slug === selectedColorSlug) ??
    activeVersion.colores[0];

  const hasMultipleVersions = activeLine.versiones.length > 1;
  const hasPhotoSwatches = Boolean(activeVersion.colores[0]?.imagen);
  const isDualPreviewLine =
    hasMultipleVersions &&
    !activeLine.coloresPropiosPorVersion &&
    hasPhotoSwatches;
  const isDurNatural = activeLine.id === "dur-natural";

  // Obras aplicadas de la línea
  const obraItems: StageItem[] = activeLine.obras.map((src, i) => ({
    id: `obra-${i}`,
    label: `${activeLine.nombre} — Obra ${i + 1}`,
    thumbLabel: `Obra ${i + 1}`,
    src,
  }));

  // Vista de acabado seleccionado:
  // - En Forma y RP: combinación lado a lado (Relieve elegido + Color elegido)
  // - En Dur Color y Dur Natural: fotografía exacta del acabado/color elegido
  const acabadoItem: StageItem | null =
    isDualPreviewLine && activeColor?.imagen
      ? {
          id: "acabado",
          label: `${activeVersion.nombre} · Color ${activeColor.nombre}`,
          thumbLabel: `${activeVersion.etiquetaCorta} · ${activeColor.nombre}`,
          src: activeVersion.imagenDestacada,
          secondarySrc: activeColor.imagen,
          primaryTag: `Textura: ${activeVersion.nombre}`,
          secondaryTag: `Color: ${activeColor.nombre}`,
        }
      : activeColor?.imagen
        ? {
            id: "acabado",
            label: activeLine.coloresPropiosPorVersion
              ? `${activeVersion.nombre} — Color ${activeColor.nombre}`
              : `${activeLine.nombre} — ${activeColor.nombre}`,
            thumbLabel: activeColor.nombre,
            src: activeColor.imagen,
          }
        : null;

  const envaseItem: StageItem = {
    id: "envase",
    label: `Envase — ${activeLine.nombre}`,
    thumbLabel: "Envase",
    src: activeLine.envase,
    contain: true,
  };

  // Máximo 6 miniaturas en 1 sola fila prolija en desktop
  const stageItems: StageItem[] = [
    ...(acabadoItem ? [acabadoItem] : []),
    ...obraItems,
    envaseItem,
  ];

  const defaultStage = obraItems[0] ?? stageItems[0] ?? envaseItem;
  const activeStage =
    stageItems.find((item) => item.id === selectedStageId) ?? defaultStage;

  function revealStageIfNeeded() {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 72 || rect.bottom < 200) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleSelectLine(line: PlasterLine) {
    const firstVer = line.versiones[0];
    setActiveLineId(line.id);
    setActiveVersionId(firstVer?.id ?? "");
    const matchingColor = firstVer?.colores.find(
      (c) => c.slug === selectedColorSlug
    );
    setSelectedColorSlug(
      matchingColor?.slug ?? firstVer?.colores[0]?.slug ?? ""
    );
    // Al cambiar de línea mostramos su obra principal (o en Dur Natural su tono/obra)
    setSelectedStageId("obra-0");
  }

  function handleSelectVersion(versionId: string) {
    const nextVer = activeLine.versiones.find((v) => v.id === versionId);
    if (!nextVer) return;
    setActiveVersionId(nextVer.id);

    const sameColor = nextVer.colores.find(
      (c) => c.slug === selectedColorSlug
    );
    if (!sameColor && nextVer.colores[0]) {
      setSelectedColorSlug(nextVer.colores[0].slug);
    }

    // Tanto en Dur Color (color en nueva textura) como en Forma/RP (vista dual Relieve + Color),
    // mostramos el acabado actualizado sin perder jamás el color elegido.
    if (nextVer.colores[0]?.imagen) {
      setSelectedStageId("acabado");
    }
  }

  function handleSelectColor(colorSlug: string, shouldScroll = false) {
    const chosen = activeVersion?.colores.find((c) => c.slug === colorSlug);
    setSelectedColorSlug(colorSlug);
    if (chosen?.imagen) {
      setSelectedStageId("acabado");
      if (shouldScroll) {
        revealStageIfNeeded();
      }
    }
  }

  const varianteLabel = hasMultipleVersions
    ? `${activeVersion.nombre} — Color ${activeColor?.nombre ?? ""}`.trim()
    : activeColor?.nombre;

  const whatsappUrl = buildProductWhatsAppUrl({
    nombre: activeLine.nombre,
    codigo: activeLine.codigo,
    colorSeleccionado: varianteLabel,
  });

  const tintometricoWhatsappUrl = buildWhatsAppUrl(
    "Hola NEA Revestimientos, quiero consultar por el sistema tintométrico (+1.000 colores) de Premecol Plaster."
  );

  // Grilla exacta en 1 fila según cantidad de miniaturas (4, 5 o 6)
  const thumbGridCols =
    stageItems.length <= 4
      ? "grid-cols-4"
      : stageItems.length === 5
        ? "grid-cols-5"
        : "grid-cols-3 sm:grid-cols-6";

  return (
    <div className="space-y-12">
      {/* =====================================================================
          1. BARRA DE LAS 6 LÍNEAS PREMECOL PLASTER
         ===================================================================== */}
      <div
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        role="tablist"
        aria-label="Líneas de Premecol Plaster"
      >
        {lines.map((line) => {
          const isActive = line.id === activeLine.id;
          return (
            <button
              key={line.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectLine(line)}
              className={[
                "group relative flex items-center gap-3 border px-3 py-2.5 text-left transition-all",
                isActive
                  ? "border-brand-cyan bg-brand-charcoal text-white shadow-xs"
                  : "border-brand-border bg-white text-brand-ink hover:border-brand-charcoal",
              ].join(" ")}
            >
              <div className="relative h-12 w-9 shrink-0 bg-white p-0.5">
                <Image
                  src={line.envase}
                  alt={line.nombre}
                  fill
                  quality={95}
                  sizes="48px"
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <span
                  className={[
                    "block truncate font-display text-sm font-semibold",
                    isActive ? "text-white" : "text-brand-ink",
                  ].join(" ")}
                >
                  {line.nombreCorto}
                </span>
                <span
                  className={[
                    "mt-0.5 block truncate text-[11px]",
                    isActive ? "text-brand-cyan-soft" : "text-zinc-500",
                  ].join(" ")}
                >
                  {line.etiquetaHero}
                </span>
              </div>
              {isActive && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-cyan"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          2. SHOWROOM DE LA LÍNEA ACTIVA (VISOR HD + CONFIGURADOR DE COMPRA)
         ===================================================================== */}
      <div
        ref={stageRef}
        className="grid scroll-mt-24 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10"
      >
        {/* Galería fotográfica en proporción 3:2 */}
        <div className="lg:col-span-7">
          {activeStage.secondarySrc ? (
            // Vista dual para Forma y RP: Relieve de grano a la izquierda + Color real elegido a la derecha
            <div className="grid aspect-[3/2] w-full grid-cols-2 gap-1 overflow-hidden border border-brand-border bg-brand-border">
              <div className="group relative h-full w-full overflow-hidden bg-brand-stone">
                <Image
                  key={`dual-primary-${activeStage.src}`}
                  src={activeStage.src}
                  alt={activeStage.primaryTag ?? activeStage.label}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute top-3 left-3 bg-brand-charcoal/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {activeStage.primaryTag}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxSrc({
                      src: activeStage.src,
                      label: activeStage.primaryTag ?? activeStage.label,
                    })
                  }
                  aria-label="Ampliar textura de grano"
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 bg-brand-charcoal/85 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-brand-cyan"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Relieve</span>
                </button>
              </div>

              <div className="group relative h-full w-full overflow-hidden bg-brand-stone">
                <Image
                  key={`dual-secondary-${activeStage.secondarySrc}`}
                  src={activeStage.secondarySrc}
                  alt={activeStage.secondaryTag ?? activeStage.label}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute top-3 left-3 bg-brand-cyan/95 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {activeStage.secondaryTag}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxSrc({
                      src: activeStage.secondarySrc!,
                      label: activeStage.secondaryTag ?? activeStage.label,
                    })
                  }
                  aria-label="Ampliar muestra de color"
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 bg-brand-charcoal/85 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-brand-cyan"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Color</span>
                </button>
              </div>
            </div>
          ) : (
            // Vista única 3:2 para Dur Color, Dur Natural, Paint, Fondo, Obras y Envase
            <div className="group relative aspect-[3/2] w-full overflow-hidden border border-brand-border bg-brand-stone">
              <Image
                key={`${activeLine.id}-${activeVersion.id}-${activeStage.id}-${activeStage.src}`}
                src={activeStage.src}
                alt={activeStage.label}
                fill
                priority
                quality={95}
                sizes="(max-width: 1024px) 100vw, 60vw"
                className={
                  activeStage.contain
                    ? "object-contain p-8"
                    : "object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                }
              />

              <button
                type="button"
                onClick={() =>
                  setLightboxSrc({
                    src: activeStage.src,
                    label: activeStage.label,
                  })
                }
                aria-label="Ampliar fotografía"
                className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 bg-brand-charcoal/85 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-brand-cyan"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ampliar</span>
              </button>
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-brand-ink">
              {activeStage.label}
            </span>
            {activeStage.secondarySrc && (
              <span className="text-[11px] text-zinc-500">
                Izquierda: relieve del grano · Derecha: tono real elegido
              </span>
            )}
          </div>

          {/* Tira única y pareja de miniaturas */}
          <div className={`mt-3 grid gap-2 ${thumbGridCols}`}>
            {stageItems.map((item) => {
              const isSelected = item.id === activeStage.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedStageId(item.id)}
                  className={[
                    "overflow-hidden border bg-white text-left transition-all",
                    isSelected
                      ? "border-brand-cyan ring-1 ring-brand-cyan"
                      : "border-brand-border opacity-80 hover:border-brand-charcoal hover:opacity-100",
                  ].join(" ")}
                >
                  <div className="relative aspect-[3/2] w-full bg-brand-stone">
                    {item.secondarySrc ? (
                      <div className="grid h-full w-full grid-cols-2">
                        <div className="relative h-full w-full">
                          <Image
                            src={item.src}
                            alt={item.primaryTag ?? item.label}
                            fill
                            quality={90}
                            sizes="80px"
                            className="object-cover"
                          />
                        </div>
                        <div className="relative h-full w-full">
                          <Image
                            src={item.secondarySrc}
                            alt={item.secondaryTag ?? item.label}
                            fill
                            quality={90}
                            sizes="80px"
                            className="object-cover"
                          />
                        </div>
                      </div>
                    ) : (
                      <Image
                        src={item.src}
                        alt={item.label}
                        fill
                        quality={90}
                        sizes="160px"
                        className={
                          item.contain ? "object-contain p-1" : "object-cover"
                        }
                      />
                    )}
                  </div>
                  <span className="block truncate px-1.5 py-1 text-center text-[10px] font-medium text-zinc-600">
                    {item.thumbLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel derecho de elección limpio y directo */}
        <div className="flex flex-col lg:col-span-5">
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-brand-cyan uppercase">
            Premecol® · {activeLine.familia}
          </p>

          <h2 className="mt-1.5 font-display text-3xl font-medium text-brand-ink sm:text-4xl">
            {activeLine.nombre}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            {activeLine.descripcion}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {(activeLine.especificaciones.uso ?? []).map((u) => (
              <span
                key={u}
                className="border border-brand-border bg-brand-stone px-2.5 py-0.5 text-xs font-medium text-brand-ink"
              >
                {u}
              </span>
            ))}
            {activeLine.sistemaTintometrico && (
              <span className="bg-brand-cyan-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
                +1.000 colores
              </span>
            )}
          </div>

          {/* Selector de Versión / Textura para Dur Color, Forma y RP */}
          {hasMultipleVersions && (
            <div className="mt-6 border-t border-brand-border pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                  1. Elegí textura / versión
                </span>
                <span className="text-xs font-semibold text-brand-ink">
                  {activeVersion.nombre}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {activeLine.versiones.map((ver) => {
                  const selected = ver.id === activeVersion.id;
                  const matchingColorImg = activeLine.coloresPropiosPorVersion
                    ? ver.colores.find((c) => c.slug === activeColor?.slug)
                        ?.imagen
                    : undefined;
                  const thumbSrc = matchingColorImg ?? ver.imagenDestacada;

                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => handleSelectVersion(ver.id)}
                      className={[
                        "flex items-center gap-3 overflow-hidden border p-1.5 text-left transition-all",
                        selected
                          ? "border-brand-cyan bg-brand-cyan-soft/50 ring-1 ring-brand-cyan"
                          : "border-brand-border bg-white hover:border-brand-charcoal",
                      ].join(" ")}
                    >
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden bg-brand-stone">
                        <Image
                          src={thumbSrc}
                          alt={ver.nombre}
                          fill
                          quality={95}
                          sizes="96px"
                          className="object-cover"
                        />
                      </div>
                      <span className="text-xs font-semibold text-brand-ink">
                        {ver.etiquetaCorta}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-2 text-xs text-zinc-500">
                {activeVersion.descripcion}
              </p>
            </div>
          )}

          {/* En Dur Natural, los 4 tonos minerales se eligen directamente acá (todo en 1 pantalla) */}
          {isDurNatural && (
            <div className="mt-6 border-t border-brand-border pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                  Elegí tu tono mineral
                </span>
                <span className="text-xs font-semibold text-brand-ink">
                  {activeColor?.nombre}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {activeVersion.colores.map((color) => {
                  const isSelected = color.slug === activeColor?.slug;
                  return (
                    <button
                      key={color.slug}
                      type="button"
                      onClick={() => handleSelectColor(color.slug, false)}
                      className={[
                        "group overflow-hidden border bg-white text-left transition-all",
                        isSelected
                          ? "border-brand-cyan ring-2 ring-brand-cyan"
                          : "border-brand-border hover:border-brand-charcoal",
                      ].join(" ")}
                    >
                      <div className="relative aspect-[3/2] w-full overflow-hidden bg-brand-stone">
                        {color.imagen && (
                          <Image
                            src={color.imagen}
                            alt={`Dur Natural ${color.nombre}`}
                            fill
                            quality={95}
                            sizes="(max-width: 640px) 50vw, 220px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <div
                        className={[
                          "flex items-center justify-between px-3 py-2",
                          isSelected ? "bg-brand-cyan-soft/75" : "bg-white",
                        ].join(" ")}
                      >
                        <span className="text-xs font-semibold text-brand-ink">
                          {color.nombre}
                        </span>
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 text-brand-cyan"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeLine.notaColores && (
                <p className="mt-2.5 text-xs text-zinc-500">
                  {activeLine.notaColores}
                </p>
              )}
            </div>
          )}

          {/* Resumen de elección (para líneas con carta extensa abajo) */}
          {!isDurNatural && (
            <div className="mt-5 flex items-center justify-between border border-brand-border bg-brand-stone/70 px-4 py-3">
              <div className="flex items-center gap-3">
                <span
                  className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-black/15"
                  style={
                    !activeColor?.imagen
                      ? { backgroundColor: activeColor?.hex ?? "#DDD" }
                      : undefined
                  }
                >
                  {activeColor?.imagen && (
                    <Image
                      src={activeColor.imagen}
                      alt={activeColor.nombre}
                      fill
                      quality={90}
                      sizes="44px"
                      className="object-cover"
                    />
                  )}
                </span>
                <div>
                  <p className="text-[11px] text-zinc-500">Tu elección</p>
                  <p className="text-sm font-semibold text-brand-ink">
                    {hasMultipleVersions
                      ? `${activeVersion.etiquetaCorta} · ${activeColor?.nombre ?? ""}`
                      : activeColor?.nombre ?? activeVersion.nombre}
                  </p>
                </div>
              </div>
              <a
                href="#carta-colores"
                className="text-xs font-semibold text-brand-cyan hover:underline"
              >
                Elegir color ↓
              </a>
            </div>
          )}

          {/* CTA principal de compra */}
          <div className="mt-6">
            <WhatsAppButton
              href={whatsappUrl}
              variant="cyan"
              size="lg"
              fullWidth
              label="Consultar por WhatsApp"
            />
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. CARTA DE COLORES (PARA LÍNEAS CON 21 TONOS ESTÁNDAR)
         ===================================================================== */}
      {!isDurNatural && (
        <section
          id="carta-colores"
          className="border-t border-brand-border pt-10"
          aria-labelledby="carta-colores-heading"
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h3
                id="carta-colores-heading"
                className="font-display text-2xl font-medium text-brand-ink"
              >
                Colores —{" "}
                {activeLine.coloresPropiosPorVersion
                  ? activeVersion.nombre
                  : activeLine.nombre}
              </h3>
              {activeLine.notaColores && (
                <p className="mt-1 text-sm text-zinc-500">
                  {activeLine.notaColores}
                </p>
              )}
            </div>
            <span className="text-xs font-medium text-zinc-500">
              Tocá cualquier color para probarlo arriba
            </span>
          </div>

          {hasPhotoSwatches ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
              {activeVersion.colores.map((color) => {
                const isSelected = color.slug === activeColor?.slug;
                return (
                  <button
                    key={`${activeVersion.id}-${color.slug}`}
                    type="button"
                    onClick={() => handleSelectColor(color.slug, true)}
                    className={[
                      "group overflow-hidden border bg-white text-left transition-all",
                      isSelected
                        ? "border-brand-cyan ring-2 ring-brand-cyan"
                        : "border-brand-border hover:border-brand-charcoal",
                    ].join(" ")}
                  >
                    <div className="relative aspect-[3/2] w-full overflow-hidden bg-brand-stone">
                      {color.imagen && (
                        <Image
                          src={color.imagen}
                          alt={`${activeVersion.nombre} ${color.nombre}`}
                          fill
                          quality={95}
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 22vw, 15vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div
                      className={[
                        "flex items-center justify-between gap-1 px-2.5 py-2",
                        isSelected ? "bg-brand-cyan-soft/75" : "bg-white",
                      ].join(" ")}
                    >
                      <span className="truncate text-xs font-medium text-brand-ink">
                        {color.nombre}
                      </span>
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-brand-cyan"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-7">
              {activeVersion.colores.map((color) => {
                const isSelected = color.slug === activeColor?.slug;
                return (
                  <button
                    key={color.slug}
                    type="button"
                    onClick={() => handleSelectColor(color.slug, false)}
                    className={[
                      "flex items-center gap-2.5 border px-3 py-2 text-left transition-all",
                      isSelected
                        ? "border-brand-cyan bg-brand-cyan-soft/70 ring-1 ring-brand-cyan"
                        : "border-brand-border bg-white hover:border-brand-charcoal",
                    ].join(" ")}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-medium text-brand-ink">
                      {color.nombre}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          4. CIERRE COMPACTO: SISTEMA TINTOMÉTRICO (+1.000 COLORES)
         ===================================================================== */}
      <section className="relative overflow-hidden border border-brand-charcoal bg-brand-charcoal text-white">
        <Image
          src="/images/plasters/tintometrico-banner.webp"
          alt="Sistema tintométrico Premecol Plaster"
          fill
          quality={90}
          sizes="100vw"
          className="object-cover opacity-20"
        />
        <div className="relative flex flex-col justify-between gap-6 p-7 sm:p-9 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 bg-brand-cyan px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sistema Tintométrico</span>
            </span>
            <h3 className="mt-3 font-display text-2xl font-medium sm:text-3xl">
              Más de 1.000 colores preparados a pedido
            </h3>
            <p className="mt-1.5 text-sm text-zinc-300">
              Te ayudamos a elegir el tono exacto y calcular los baldes para tu
              obra.
            </p>
          </div>

          <WhatsAppButton
            href={tintometricoWhatsappUrl}
            variant="cyan"
            size="lg"
            label="Consultar color a medida"
            className="shrink-0"
          />
        </div>
      </section>

      {/* =====================================================================
          LIGHTBOX A PANTALLA COMPLETA
         ===================================================================== */}
      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${lightboxSrc.label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Cerrar vista ampliada"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center bg-white/10 text-white transition-colors hover:bg-brand-cyan"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            className="relative h-[82vh] w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={lightboxSrc.src}
              alt={lightboxSrc.label}
              fill
              quality={95}
              sizes="95vw"
              className="object-contain"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
              <span className="inline-block bg-black/75 px-4 py-1.5 font-display text-sm text-white">
                {lightboxSrc.label}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
