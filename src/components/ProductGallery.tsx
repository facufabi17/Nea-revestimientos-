"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";

// Galería fotográfica interactiva con selector de miniaturas y Lightbox con zoom
// para apreciar texturas arquitectónicas en detalle sin abandonar la ficha del producto.

export interface ProductGalleryProps {
  images: string[];
  productName: string;
  isNew?: boolean;
}

// Determina una etiqueta descriptiva precisa según el tipo de fotografía del material
function getImageLabel(src: string, index: number): string {
  const lower = src.toLowerCase();
  if (lower.includes("-obra")) return "Aplicado en obra";
  if (lower.includes("aplicacion")) return "Aplicación en obra";
  if (lower.includes("cobertura")) return "Cobertura base";
  if (lower.includes("muestra")) return "Muestra PlasterCOLOR";
  if (
    lower.includes("textura") ||
    lower.includes("detalle") ||
    lower.includes("dur-natural-")
  ) {
    return "Textura del material";
  }
  const fallback = ["Vista principal", "Detalle del material", "Vista complementaria"];
  return fallback[index] ?? `Vista ${index + 1}`;
}

export function ProductGallery({
  images,
  productName,
  isNew = false,
}: ProductGalleryProps) {
  const safeImages =
    images.length > 0 ? images : ["/images/hero-showroom.webp"];

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  const currentImage = safeImages[activeIndex] ?? safeImages[0]!;
  const currentLabel = getImageLabel(currentImage, activeIndex);

  const goPrevious = useCallback(() => {
    setIsZoomed(false);
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  }, [safeImages.length]);

  const goNext = useCallback(() => {
    setIsZoomed(false);
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  }, [safeImages.length]);

  // Navegación por teclado cuando el lightbox está abierto
  useEffect(() => {
    if (!lightboxOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxOpen(false);
        setIsZoomed(false);
      } else if (event.key === "ArrowLeft") {
        goPrevious();
      } else if (event.key === "ArrowRight") {
        goNext();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, goPrevious, goNext]);

  return (
    <div className="space-y-4">
      {/* Fotografía principal */}
      <div className="group relative aspect-[4/3] w-full overflow-hidden border border-brand-border bg-brand-stone">
        <button
          type="button"
          onClick={() => {
            setIsZoomed(false);
            setLightboxOpen(true);
          }}
          aria-label={`Ampliar imagen de ${productName}`}
          className="relative block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan"
        >
          <Image
            src={currentImage}
            alt={`${productName} — ${currentLabel}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        </button>

        {/* Badge superior y etiqueta de toma */}
        <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2">
          {isNew && (
            <span className="bg-brand-cyan px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase shadow-xs">
              Nuevo
            </span>
          )}
          <span className="bg-brand-ink/75 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-xs">
            {currentLabel}
          </span>
        </div>

        {/* Marca de agua sutil de NEA rev */}
        <div className="pointer-events-none absolute bottom-4 left-4 opacity-55">
          <NeaLogo variant="minimal" size={44} minimalColor="#FFFFFF" />
        </div>

        {/* Botón ampliar */}
        <button
          type="button"
          onClick={() => {
            setIsZoomed(false);
            setLightboxOpen(true);
          }}
          className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 bg-white/90 px-3 py-1.5 text-xs font-medium text-brand-ink shadow-sm backdrop-blur-xs transition-colors hover:bg-brand-cyan hover:text-white"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ver en detalle</span>
        </button>

        {/* Controles laterales si hay más de una fotografía */}
        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrevious}
              aria-label="Imagen anterior"
              className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/85 text-brand-ink opacity-90 shadow-sm backdrop-blur-xs transition-all hover:bg-brand-cyan hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Imagen siguiente"
              className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/85 text-brand-ink opacity-90 shadow-sm backdrop-blur-xs transition-all hover:bg-brand-cyan hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Tira de miniaturas */}
      {safeImages.length > 1 && (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {safeImages.map((src, index) => {
            const isSelected = index === activeIndex;
            const label = getImageLabel(src, index);
            return (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Ver ${label}`}
                aria-current={isSelected ? "true" : undefined}
                className={[
                  "group relative aspect-[4/3] overflow-hidden border bg-brand-stone transition-all",
                  isSelected
                    ? "border-brand-cyan ring-2 ring-brand-cyan/30"
                    : "border-brand-border opacity-75 hover:opacity-100",
                ].join(" ")}
              >
                <Image
                  src={src}
                  alt={`${productName} — miniatura ${label}`}
                  fill
                  sizes="140px"
                  className="object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 truncate bg-brand-ink/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox a pantalla completa con zoom de textura */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galería ampliada de ${productName}`}
          className="fixed inset-0 z-50 flex flex-col bg-brand-ink/95 p-4 backdrop-blur-md sm:p-6"
          onClick={() => {
            setLightboxOpen(false);
            setIsZoomed(false);
          }}
        >
          {/* Barra superior del lightbox */}
          <div
            className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 pb-4 text-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="truncate font-display text-base font-medium sm:text-lg">
                {productName}
              </p>
              <p className="text-xs text-zinc-400">
                {currentLabel} · {activeIndex + 1} / {safeImages.length}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsZoomed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-cyan"
              >
                {isZoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Alejar</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4" />
                    <span className="hidden sm:inline">Acercar textura</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setIsZoomed(false);
                }}
                aria-label="Cerrar vista ampliada"
                className="inline-flex h-9 w-9 items-center justify-center border border-white/20 bg-white/10 text-white transition-colors hover:bg-white hover:text-brand-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Escenario de imagen ampliada */}
          <div
            className="relative mx-auto flex flex-1 w-full max-w-6xl items-center justify-center overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              onClick={() => setIsZoomed((prev) => !prev)}
              className={[
                "relative h-full w-full max-h-[76vh] transition-transform duration-300 ease-out",
                isZoomed ? "scale-150 cursor-zoom-out" : "scale-100 cursor-zoom-in",
              ].join(" ")}
            >
              <Image
                src={currentImage}
                alt={`${productName} — ${currentLabel} ampliada`}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrevious}
                  aria-label="Fotografía anterior"
                  className="absolute top-1/2 left-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-brand-charcoal/80 text-white transition-colors hover:bg-brand-cyan sm:left-4"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Fotografía siguiente"
                  className="absolute top-1/2 right-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-brand-charcoal/80 text-white transition-colors hover:bg-brand-cyan sm:right-4"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
