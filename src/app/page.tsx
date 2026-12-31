import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Layers,
  MessageSquareHeart,
} from "lucide-react";
import { CategoryPills } from "@/components/CategoryPills";
import { HeroBannerSlider } from "@/components/HeroBannerSlider";
import { ProductCard } from "@/components/ProductCard";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  getAllCategories,
  getAllProducts,
  getFeaturedProducts,
  getProductCountByCategory,
} from "@/lib/catalog";
import type { CategorySlug } from "@/types/catalog";

// Página principal (Home) — Showroom arquitectónico digital de NEA Revestimientos S.R.L.

export default function HomePage() {
  const categories = getAllCategories();
  const allProducts = getAllProducts();
  const featuredProducts = getFeaturedProducts(6);

  const productCounts = categories.reduce(
    (acc, category) => {
      acc[category.slug] = getProductCountByCategory(category.slug);
      return acc;
    },
    {} as Record<CategorySlug, number>
  );

  const valuePillars = [
    {
      icon: Compass,
      titulo: "Asesoramiento arquitectónico",
      descripcion:
        "Acompañamos a estudios, profesionales y particulares en la selección técnica, cálculo de m² y combinación de texturas para cada ambiente.",
    },
    {
      icon: Layers,
      titulo: "Variedad de materiales curados",
      descripcion:
        "Cerámicos rectificados, porcelanatos de alto tránsito, pisos SPC, wall panels acústicos y plasters minerales listos para obra.",
    },
    {
      icon: MessageSquareHeart,
      titulo: "Atención personalizada",
      descripcion:
        "Respuesta ágil por WhatsApp, consulta de partidas, coordinación de muestras y retiro o envío programado en toda la región NEA.",
    },
  ];

  return (
    <>
      {/* 1. HERO ARQUITECTÓNICO CORREDIZO (CAMBIO AUTOMÁTICO CADA 5 SEGUNDOS) */}
      <HeroBannerSlider
        totalProducts={allProducts.length}
        totalCategories={categories.length}
      />

      {/* 2. BARRA HORIZONTAL DE ACCESO RÁPIDO (ESTILO HISTORIAS DESTACADAS) */}
      <section
        aria-label="Acceso rápido a categorías"
        className="border-b border-brand-border bg-white py-8 sm:py-10"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="mb-5 text-center font-display text-xs font-semibold tracking-[0.22em] text-zinc-500 uppercase">
            Acceso rápido por material
          </p>
          <CategoryPills
            categories={categories}
            productCounts={productCounts}
            showAllOption
            totalProducts={allProducts.length}
          />
        </div>
      </section>

      {/* 3. GRILLA VISUAL DE LAS 4 CATEGORÍAS PRINCIPALES */}
      <section className="bg-brand-stone py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
                Líneas de producto
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium text-brand-ink sm:text-4xl">
                Explorá por categoría
              </h2>
            </div>
            <Link
              href="/catalogo"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink transition-colors hover:text-brand-cyan"
            >
              <span>Ver catálogo completo</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {categories.map((category) => {
              const count = productCounts[category.slug] ?? 0;
              return (
                <Link
                  key={category.slug}
                  href={`/catalogo/${category.slug}`}
                  className="group relative flex min-h-[300px] flex-col justify-end overflow-hidden border border-brand-border bg-brand-charcoal sm:min-h-[340px]"
                >
                  <Image
                    src={category.imagen}
                    alt={`${category.nombre} — NEA Revestimientos`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/35 to-brand-ink/10 transition-opacity duration-300 group-hover:from-brand-ink/90"
                  />

                  {/* Contador de materiales */}
                  <span className="absolute top-4 right-4 bg-brand-charcoal/90 px-3 py-1 text-xs font-medium tracking-wide text-white backdrop-blur-xs">
                    {count} {count === 1 ? "producto" : "productos"}
                  </span>

                  <div className="relative z-10 p-6 sm:p-8">
                    <span className="inline-block bg-brand-cyan px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-white uppercase">
                      {category.tituloDestacado}
                    </span>
                    <h3 className="mt-2.5 font-display text-2xl font-medium text-white sm:text-3xl">
                      {category.nombre}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-200">
                      {category.descripcionCorta}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-brand-cyan uppercase transition-transform duration-300 group-hover:translate-x-1">
                      <span>Explorar {category.nombre}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. LANZAMIENTOS Y DESTACADOS */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
                Selección showroom
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium text-brand-ink sm:text-4xl">
                Lanzamientos y destacados
              </h2>
              <p className="mt-2 max-w-xl text-sm text-zinc-600">
                Pasá el cursor sobre cada material para previsualizar su textura
                en detalle o ingresá a la ficha técnica completa.
              </p>
            </div>
            <Link
              href="/catalogo"
              className="inline-flex items-center gap-1.5 border border-brand-border px-4 py-2.5 text-xs font-semibold tracking-wider text-brand-ink uppercase transition-colors hover:border-brand-cyan hover:text-brand-cyan"
            >
              <span>Ver los {allProducts.length} materiales</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. BLOQUE DE VALOR INSTITUCIONAL + CTA DE ASESORAMIENTO */}
      <section className="border-t border-brand-border bg-brand-stone py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
              Por qué elegir NEA Revestimientos
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium text-brand-ink sm:text-4xl">
              Respaldo técnico en cada etapa de tu obra
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {valuePillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.titulo}
                  className="border border-brand-border bg-white p-7"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-charcoal">
                    <Icon
                      className="h-5 w-5 text-brand-cyan"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-medium text-brand-ink">
                    {pillar.titulo}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                    {pillar.descripcion}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Franja de contacto directo para cotizaciones de proyectos */}
          <div className="mt-12 flex flex-col items-start justify-between gap-6 bg-brand-charcoal p-8 text-white sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="font-display text-2xl font-medium leading-snug sm:text-3xl">
                ¿Tenés un proyecto o reforma en marcha?{" "}
                <span className="inline-block bg-brand-cyan px-2.5 py-0.5 text-white">
                  Te asesoramos sin cargo.
                </span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                Envianos los m² aproximados o las referencias que te gustaron
                del catálogo y preparamos una propuesta técnica y comercial a
                medida.
              </p>
            </div>
            <div className="shrink-0">
              <WhatsAppButton
                variant="cyan"
                size="lg"
                label="Solicitar asesoramiento profesional"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
