"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { siteConfig } from "@/config/site";

// Banner corredizo (carousel) arquitectónico para el Hero de la Home.
// Cambia automáticamente cada 5 segundos con controles táctiles (swipe), flechas e indicadores.

interface HeroSlide {
  id: string;
  badge: string;
  tituloLinea1: string;
  tituloDestacado: string;
  descripcion: string;
  ctaLabel: string;
  ctaHref: string;
  imagen: string;
  imagenAlt: string;
  whatsappMensaje?: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "showroom",
    badge: siteConfig.lema,
    tituloLinea1: "Un cambio de pared.",
    tituloDestacado: "Una nueva atmósfera.",
    descripcion: `${siteConfig.subtituloHero}. Explorá revestimientos cerámicos, pisos técnicos, wall panels acústicos y plasters minerales seleccionados para obras contemporáneas.`,
    ctaLabel: "Explorar catálogo",
    ctaHref: "/catalogo",
    imagen: "/images/hero-showroom.webp",
    imagenAlt:
      "Espacio arquitectónico revestido con wall panel wood acústico, piedra travertino y porcelanato cemento",
  },
  {
    id: "plasters",
    badge: "Premecol® Plaster · 6 líneas oficiales",
    tituloLinea1: "Color y textura mineral.",
    tituloDestacado: "Alternativa a la pintura.",
    descripcion:
      "Dur Color, Forma, Dur Natural, RP, Paint y Fondo Color para exteriores, interiores, paredes y cielorrasos con más de 1.000 tonos disponibles.",
    ctaLabel: "Ver Plasters",
    ctaHref: "/catalogo/plasters",
    imagen: "/images/plasters/dur-color/obra-3.webp",
    imagenAlt:
      "Living moderno revestido con Premecol Plaster Dur Color con brillo mineral",
    whatsappMensaje:
      "Hola NEA Revestimientos, quiero consultar sobre las líneas de Premecol Plaster.",
  },
  {
    id: "wall-panels",
    badge: "Wall Panels · Diseño y confort acústico",
    tituloLinea1: "Calidez en relieve.",
    tituloDestacado: "Sin obra húmeda.",
    descripcion:
      "Paneles listonados Wood Acústico y perfiles WPC de instalación rápida y limpia para transformar livings, oficinas y locales comerciales.",
    ctaLabel: "Ver Wall Panels",
    ctaHref: "/catalogo/wall-panels",
    imagen: "/images/productos/wood-acustico-roble-obra.webp",
    imagenAlt: "Ambiente contemporáneo revestido con Wall Panel Wood Acústico",
    whatsappMensaje:
      "Hola NEA Revestimientos, quiero consultar sobre Wall Panels y Wood Acústico.",
  },
  {
    id: "ceramicos-pisos",
    badge: "Cerámicos & Pisos · Alto tránsito",
    tituloLinea1: "Texturas que perduran.",
    tituloDestacado: "Base de tu proyecto.",
    descripcion:
      "Porcelanatos rectificados, travertinos arquitectónicos y pisos vinílicos SPC resistentes al agua para proyectos residenciales y comerciales.",
    ctaLabel: "Ver Cerámicos y Pisos",
    ctaHref: "/catalogo/ceramicos",
    imagen: "/images/productos/travertino-raw-obra.webp",
    imagenAlt: "Muro arquitectónico revestido con placa Travertino Raw",
    whatsappMensaje:
      "Hola NEA Revestimientos, quiero consultar sobre cerámicos, porcelanatos y pisos.",
  },
];

const AUTOPLAY_INTERVAL_MS = 5000;

interface HeroBannerSliderProps {
  totalProducts: number;
  totalCategories: number;
}

export function HeroBannerSlider({
  totalProducts,
  totalCategories,
}: HeroBannerSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const totalSlides = HERO_SLIDES.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Cambio automático cada 5 segundos (pausa suavemente al pasar el mouse encima)
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(goNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, goNext, activeIndex]);

  function handleTouchStart(event: React.TouchEvent<HTMLElement>) {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLElement>) {
    const startX = touchStartXRef.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX === null || endX === undefined) return;

    const delta = endX - startX;
    if (Math.abs(delta) < 45) return;
    if (delta < 0) {
      goNext();
    } else {
      goPrev();
    }
  }

  const currentSlide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0]!;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Destacados de NEA Revestimientos"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden bg-brand-ink"
    >
      <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[650px]">
        {/* Capas de imágenes con crossfade y zoom arquitectónico sutil */}
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={[
                "pointer-events-none absolute inset-0 transition-opacity duration-700 ease-in-out",
                isActive ? "opacity-100" : "opacity-0",
              ].join(" ")}
            >
              <Image
                src={slide.imagen}
                alt={slide.imagenAlt}
                fill
                priority={idx === 0}
                quality={90}
                sizes="100vw"
                className={[
                  "object-cover object-center transition-transform duration-[5500ms] ease-out",
                  isActive ? "scale-105" : "scale-100",
                ].join(" ")}
              />
            </div>
          );
        })}

        {/* Gradiente sobrio para máxima legibilidad editorial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-ink/88 via-brand-ink/60 to-brand-ink/25"
        />

        {/* Contenido del slide activo */}
        <div className="relative z-10 mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-16 pb-24 sm:min-h-[600px] sm:px-6 lg:min-h-[650px] lg:px-8">
          <div key={currentSlide.id} className="max-w-2xl">
            <p className="inline-flex items-center gap-2 border border-white/20 bg-brand-ink/55 px-3 py-1 text-[11px] font-medium tracking-[0.2em] text-zinc-200 uppercase backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
              {currentSlide.badge}
            </p>

            {/* Título con recurso gráfico característico de @nearevestimientos */}
            <h1 className="mt-6 font-display text-4xl font-medium leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              <span className="block">{currentSlide.tituloLinea1}</span>
              <span className="mt-2.5 inline-block bg-brand-cyan px-3.5 py-1 text-white shadow-sm">
                {currentSlide.tituloDestacado}
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-200 sm:text-lg">
              {currentSlide.descripcion}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href={currentSlide.ctaHref}
                className="inline-flex items-center justify-center gap-2 bg-white px-6 py-3.5 text-sm font-semibold tracking-wide text-brand-ink transition-colors hover:bg-brand-stone sm:text-base"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <WhatsAppButton
                variant="cyan"
                size="lg"
                message={currentSlide.whatsappMensaje}
                label="Consultar por WhatsApp"
              />
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-white/15 pt-5 text-xs text-zinc-300">
              <span>
                <strong className="font-display text-sm text-white">
                  {totalProducts}+
                </strong>{" "}
                líneas en catálogo digital
              </span>
              <span>
                <strong className="font-display text-sm text-white">
                  {totalCategories}
                </strong>{" "}
                categorías arquitectónicas
              </span>
              <span>Atención a estudios y obras</span>
            </div>
          </div>
        </div>

        {/* Flechas laterales discretas en pantallas medianas y grandes */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide anterior"
          className="absolute top-1/2 left-4 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-brand-ink/45 text-white backdrop-blur-xs transition-colors hover:border-brand-cyan hover:bg-brand-cyan md:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="Slide siguiente"
          className="absolute top-1/2 right-4 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-brand-ink/45 text-white backdrop-blur-xs transition-colors hover:border-brand-cyan hover:bg-brand-cyan md:inline-flex"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Barra inferior de indicadores + control rápido móvil */}
        <div className="absolute inset-x-0 bottom-5 z-20">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Seleccionar diapositiva del banner"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Ver ${slide.tituloDestacado}`}
                    onClick={() => setActiveIndex(idx)}
                    className={[
                      "h-1.5 transition-all duration-300",
                      isActive
                        ? "w-10 bg-brand-cyan"
                        : "w-5 bg-white/35 hover:bg-white/65",
                    ].join(" ")}
                  />
                );
              })}
            </div>

            <span className="font-mono text-xs text-white/75">
              0{activeIndex + 1} / 0{totalSlides}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
