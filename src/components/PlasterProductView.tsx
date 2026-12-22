"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, X, ZoomIn } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { buildProductWhatsAppUrl } from "@/config/site";
import type { Category, PlasterLine } from "@/types/catalog";

// Ficha interactiva enfocada en compra para cada línea Premecol Plaster (/producto/[slug]).
// Misma lógica limpia del showroom: vista dual (Relieve + Color) en Forma y RP,
// selector directo de 4 tonos minerales en Dur Natural y cambio coherente Liso/Labrado en Dur Color.

interface PlasterProductViewProps {
  line: PlasterLine;
  category: Category;
}

interface GalleryItem {
  id: string;
  label: string;
  thumbLabel: string;
  src: string;
  secondarySrc?: string;
  primaryTag?: string;
  secondaryTag?: string;
  contain?: boolean;
}

export function PlasterProductView({
  line,
  category,
}: PlasterProductViewProps) {
  const firstVersion = line.versiones[0];
  const [activeVersionId, setActiveVersionId] = useState(
    firstVersion?.id ?? ""
  );
  const [selectedColorSlug, setSelectedColorSlug] = useState(
    firstVersion?.colores[0]?.slug ?? ""
  );
  const [selectedGalleryId, setSelectedGalleryId] = useState<string>("obra-0");
  const [lightboxSrc, setLightboxSrc] = useState<{
    src: string;
    label: string;
  } | null>(null);
  const [copiedSku, setCopiedSku] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!lightboxSrc) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxSrc(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxSrc]);

  const activeVersion =
    line.versiones.find((v) => v.id === activeVersionId) ?? firstVersion;
  if (!activeVersion) return null;

  const activeColor =
    activeVersion.colores.find((c) => c.slug === selectedColorSlug) ??
    activeVersion.colores[0];

  const hasMultipleVersions = line.versiones.length > 1;
  const hasPhotoSwatches = Boolean(activeVersion.colores[0]?.imagen);
  const isDualPreviewLine =
    hasMultipleVersions && !line.coloresPropiosPorVersion && hasPhotoSwatches;
  const isDurNatural = line.id === "dur-natural";

  const obraItems: GalleryItem[] = line.obras.map((src, i) => ({
    id: `obra-${i}`,
    label: `${line.nombre} — Obra ${i + 1}`,
    thumbLabel: `Obra ${i + 1}`,
    src,
  }));

  const acabadoItem: GalleryItem | null =
    isDualPreviewLine && activeColor?.imagen
      ? {
          id: "activo",
          label: `${activeVersion.nombre} · Color ${activeColor.nombre}`,
          thumbLabel: `${activeVersion.etiquetaCorta} · ${activeColor.nombre}`,
          src: activeVersion.imagenDestacada,
          secondarySrc: activeColor.imagen,
          primaryTag: `Textura: ${activeVersion.nombre}`,
          secondaryTag: `Color: ${activeColor.nombre}`,
        }
      : activeColor?.imagen
        ? {
            id: "activo",
            label: line.coloresPropiosPorVersion
              ? `${activeVersion.nombre} — Color ${activeColor.nombre}`
              : `${line.nombre} — ${activeColor.nombre}`,
            thumbLabel: activeColor.nombre,
            src: activeColor.imagen,
          }
        : null;

  const envaseItem: GalleryItem = {
    id: "envase",
    label: `Envase — ${line.nombre}`,
    thumbLabel: "Envase",
    src: line.envase,
    contain: true,
  };

  const galleryItems: GalleryItem[] = [
    ...(acabadoItem ? [acabadoItem] : []),
    ...obraItems,
    envaseItem,
  ];

  const fallbackImage: GalleryItem =
    obraItems[0] ?? galleryItems[0] ?? envaseItem;
  const activeImage =
    galleryItems.find((item) => item.id === selectedGalleryId) ?? fallbackImage;

  function revealStageIfNeeded() {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 72 || rect.bottom < 200) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleSelectVersion(versionId: string) {
    const nextVer = line.versiones.find((v) => v.id === versionId);
    if (!nextVer) return;
    setActiveVersionId(nextVer.id);

    const sameColor = nextVer.colores.find(
      (c) => c.slug === selectedColorSlug
    );
    if (!sameColor && nextVer.colores[0]) {
      setSelectedColorSlug(nextVer.colores[0].slug);
    }

    if (nextVer.colores[0]?.imagen) {
      setSelectedGalleryId("activo");
    }
  }

  function handleSelectColor(colorSlug: string, shouldScroll = false) {
    const chosen = activeVersion?.colores.find((c) => c.slug === colorSlug);
    setSelectedColorSlug(colorSlug);
    if (chosen?.imagen) {
      setSelectedGalleryId("activo");
      if (shouldScroll) {
        revealStageIfNeeded();
      }
    }
  }

  async function handleCopySku() {
    try {
      await navigator.clipboard.writeText(line.codigo);
      setCopiedSku(true);
      window.setTimeout(() => setCopiedSku(false), 2000);
    } catch {
      setCopiedSku(false);
    }
  }

  const varianteSeleccionada = hasMultipleVersions
    ? `${activeVersion.nombre} — Color ${activeColor?.nombre ?? ""}`.trim()
    : activeColor?.nombre;

  const whatsappUrl = buildProductWhatsAppUrl({
    nombre: line.nombre,
    codigo: line.codigo,
    colorSeleccionado: varianteSeleccionada,
  });

  const thumbGridCols =
    galleryItems.length <= 4
      ? "grid-cols-4"
      : galleryItems.length === 5
        ? "grid-cols-5"
        : "grid-cols-3 sm:grid-cols-6";

  return (
    <div className="space-y-12">
      {/* =====================================================================
          VISOR PRINCIPAL HD + CONFIGURADOR DE COMPRA
         ===================================================================== */}
      <div
        ref={stageRef}
        className="grid scroll-mt-24 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10"
      >
        {/* Columna izquierda: Visor 3:2 */}
        <div className="lg:col-span-7">
          {activeImage.secondarySrc ? (
            <div className="grid aspect-[3/2] w-full grid-cols-2 gap-1 overflow-hidden border border-brand-border bg-brand-border">
              <div className="group relative h-full w-full overflow-hidden bg-brand-stone">
                <Image
                  key={`dual-primary-${activeImage.src}`}
                  src={activeImage.src}
                  alt={activeImage.primaryTag ?? activeImage.label}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute top-3 left-3 bg-brand-charcoal/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {activeImage.primaryTag}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxSrc({
                      src: activeImage.src,
                      label: activeImage.primaryTag ?? activeImage.label,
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
                  key={`dual-secondary-${activeImage.secondarySrc}`}
                  src={activeImage.secondarySrc}
                  alt={activeImage.secondaryTag ?? activeImage.label}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute top-3 left-3 bg-brand-cyan/95 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {activeImage.secondaryTag}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxSrc({
                      src: activeImage.secondarySrc!,
                      label: activeImage.secondaryTag ?? activeImage.label,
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
            <div className="group relative aspect-[3/2] w-full overflow-hidden border border-brand-border bg-brand-stone">
              <Image
                key={`${activeVersion.id}-${activeImage.id}-${activeImage.src}`}
                src={activeImage.src}
                alt={activeImage.label}
                fill
                priority
                quality={95}
                sizes="(max-width: 1024px) 100vw, 60vw"
                className={
                  activeImage.contain
                    ? "object-contain p-8"
                    : "object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                }
              />

              <button
                type="button"
                onClick={() =>
                  setLightboxSrc({
                    src: activeImage.src,
                    label: activeImage.label,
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
              {activeImage.label}
            </span>
            {activeImage.secondarySrc && (
              <span className="text-[11px] text-zinc-500">
                Izquierda: relieve del grano · Derecha: tono real elegido
              </span>
            )}
          </div>

          {/* Tira única de miniaturas */}
          <div className={`mt-3 grid gap-2 ${thumbGridCols}`}>
            {galleryItems.map((item) => {
              const isSelected = item.id === activeImage.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedGalleryId(item.id)}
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

        {/* Columna derecha */}
        <div className="flex flex-col lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Link
                href={`/catalogo/${category.slug}`}
                className="bg-brand-charcoal px-2.5 py-1 font-medium text-white transition-colors hover:bg-brand-cyan"
              >
                {category.nombre}
              </Link>
              <span className="font-medium text-brand-cyan">
                {line.familia}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopySku}
              title="Copiar código SKU"
              className="inline-flex items-center gap-1.5 border border-brand-border bg-brand-stone/80 px-2.5 py-1 font-mono text-xs font-medium text-brand-charcoal transition-colors hover:border-brand-cyan hover:text-brand-cyan"
            >
              <span>{line.codigo}</span>
              {copiedSku ? (
                <Check
                  className="h-3.5 w-3.5 text-brand-cyan"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              )}
            </button>
          </div>

          <h1 className="mt-4 font-display text-3xl font-medium text-brand-ink sm:text-4xl">
            {line.nombre}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            {line.descripcion}
          </p>

          {line.especificaciones.uso && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {line.especificaciones.uso.map((uso) => (
                <span
                  key={uso}
                  className="border border-brand-border bg-brand-stone px-2.5 py-0.5 text-xs font-medium text-brand-ink"
                >
                  {uso}
                </span>
              ))}
              {line.sistemaTintometrico && (
                <span className="bg-brand-cyan-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
                  +1.000 colores
                </span>
              )}
            </div>
          )}

          {/* Selector de Versión / Textura */}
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
                {line.versiones.map((ver) => {
                  const isSelected = ver.id === activeVersion.id;
                  const matchingColorImg = line.coloresPropiosPorVersion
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
                        isSelected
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

          {/* Selector directo de 4 tonos minerales en Dur Natural */}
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

              {line.notaColores && (
                <p className="mt-2.5 text-xs text-zinc-500">
                  {line.notaColores}
                </p>
              )}
            </div>
          )}

          {/* Resumen de elección para líneas con carta de 21 colores */}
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
                href="#paleta-colores"
                className="text-xs font-semibold text-brand-cyan hover:underline"
              >
                Elegir color ↓
              </a>
            </div>
          )}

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
          PALETA DE COLORES (PARA LÍNEAS CON 21 TONOS ESTÁNDAR)
         ===================================================================== */}
      {!isDurNatural && (
        <section
          id="paleta-colores"
          className="border-t border-brand-border pt-10"
          aria-labelledby="paleta-colores-heading"
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2
                id="paleta-colores-heading"
                className="font-display text-2xl font-medium text-brand-ink"
              >
                Colores —{" "}
                {line.coloresPropiosPorVersion
                  ? activeVersion.nombre
                  : line.nombre}
              </h2>
              {line.notaColores && (
                <p className="mt-1 text-sm text-zinc-500">{line.notaColores}</p>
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
                          alt={color.nombre}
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
