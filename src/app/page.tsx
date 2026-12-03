import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Layers,
  MessageSquareHeart,
} from "lucide-react";
import { CategoryPills } from "@/components/CategoryPills";
import { NeaLogo } from "@/components/NeaLogo";
import { ProductCard } from "@/components/ProductCard";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { siteConfig } from "@/config/site";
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
      {/* 1. HERO ARQUITECTÓNICO */}
      <section className="relative overflow-hidden bg-brand-ink">
        <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[650px]">
          <Image
            src="/images/hero-showroom.webp"
            alt="Espacio arquitectónico revestido con wall panel wood acústico, piedra travertino y porcelanato cemento"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          {/* Gradiente sobrio para legibilidad editorial */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-brand-ink/85 via-brand-ink/55 to-brand-ink/20"
          />

          <div className="relative z-10 mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-16 sm:min-h-[600px] sm:px-6 lg:min-h-[650px] lg:px-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 border border-white/20 bg-brand-ink/50 px-3 py-1 text-[11px] font-medium tracking-[0.2em] text-zinc-200 uppercase backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan" />
                {siteConfig.lema}
              </p>

              {/* Título con recurso gráfico característico de @nearevestimientos */}
              <h1 className="mt-6 font-display text-4xl font-medium leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                <span className="block">Un cambio de pared.</span>
                <span className="mt-2.5 inline-block bg-brand-cyan px-3.5 py-1 text-white shadow-sm">
                  Una nueva atmósfera.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-200 sm:text-lg">
                {siteConfig.subtituloHero}. Explorá revestimientos cerámicos,
                pisos técnicos, wall panels acústicos y plasters minerales
                seleccionados para obras contemporáneas.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/catalogo"
                  className="inline-flex items-center justify-center gap-2 bg-white px-6 py-3.5 text-sm font-semibold tracking-wide text-brand-ink transition-colors hover:bg-brand-stone sm:text-base"
                >
                  <span>Explorar catálogo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <WhatsAppButton
                  variant="cyan"
                  size="lg"
                  label="Consultar por WhatsApp"
                />
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-white/15 pt-5 text-xs text-zinc-300">
                <span>
                  <strong className="font-display text-sm text-white">
                    {allProducts.length}+
                  </strong>{" "}
                  líneas en catálogo digital
                </span>
                <span>
                  <strong className="font-display text-sm text-white">
                    {categories.length}
                  </strong>{" "}
                  categorías arquitectónicas
                </span>
                <span>Atención a estudios y obras</span>
              </div>
            </div>

            {/* Marca de agua institucional discreta en desktop */}
            <div className="pointer-events-none absolute right-8 bottom-8 hidden opacity-70 lg:block">
              <NeaLogo variant="minimal" size={64} minimalColor="#FFFFFF" />
            </div>
          </div>
        </div>
      </section>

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
                label="Solicitar asesoramiento"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
