import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { CatalogFilters } from "@/components/CatalogFilters";
import { PlasterCatalogShowroom } from "@/components/PlasterCatalogShowroom";
import { plasterLines } from "@/data/plasters";
import {
  getAllCategories,
  getCategoryBySlug,
  getProductsByCategory,
} from "@/lib/catalog";

// Página estática (SSG) para cada categoría del catálogo: /catalogo/[categoria]

interface CategoryPageProps {
  params: Promise<{ categoria: string }>;
}

// Pre-generación estática de todas las categorías habilitadas para despliegue óptimo en Vercel
export function generateStaticParams() {
  return getAllCategories().map((category) => ({
    categoria: category.slug,
  }));
}

// Metadata SEO dinámica por categoría
export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { categoria } = await params;
  const category = getCategoryBySlug(categoria);

  if (!category) {
    return {
      title: "Categoría no encontrada",
    };
  }

  return {
    title: `${category.nombre} — Catálogo`,
    description: category.descripcion,
    openGraph: {
      title: `${category.nombre} | NEA Revestimientos S.R.L.`,
      description: category.descripcionCorta,
      images: [
        {
          url: category.imagen,
          alt: `${category.nombre} — NEA Revestimientos`,
        },
      ],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { categoria } = await params;
  const category = getCategoryBySlug(categoria);

  if (!category) {
    notFound();
  }

  const categoryProducts = getProductsByCategory(category.slug);

  return (
    <div className="bg-white">
      {/* Encabezado limpio y compacto de categoría */}
      <section className="border-b border-brand-border bg-brand-stone py-8 sm:py-11">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Ruta de navegación"
            className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500"
          >
            <Link href="/" className="transition-colors hover:text-brand-cyan">
              Inicio
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href="/catalogo"
              className="transition-colors hover:text-brand-cyan"
            >
              Catálogo
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-brand-ink">
              {category.nombre}
            </span>
          </nav>

          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-medium leading-tight text-brand-ink sm:text-4xl">
                <span>{category.tituloLineaSuperior} </span>
                <span className="mt-1 inline-block bg-brand-cyan px-2.5 py-0.5 text-white">
                  {category.tituloDestacado}
                </span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                {category.descripcion}
              </p>
            </div>

            <span className="inline-block self-start border border-brand-border bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-600 lg:self-auto">
              <strong className="font-display text-sm font-semibold text-brand-ink">
                {categoryProducts.length}
              </strong>{" "}
              {category.slug === "plasters"
                ? "líneas Premecol Plaster"
                : categoryProducts.length === 1
                  ? "material"
                  : "materiales"}
            </span>
          </div>
        </div>
      </section>

      {/* Catálogo visual interactivo para Plasters o filtros estándar para el resto */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {category.slug === "plasters" ? (
            <PlasterCatalogShowroom lines={plasterLines} />
          ) : (
            <Suspense
              fallback={
                <div className="border border-brand-border bg-brand-stone/50 p-10 text-center text-sm text-zinc-500">
                  Cargando productos...
                </div>
              }
            >
              <CatalogFilters
                products={categoryProducts}
                lockedCategory={category.slug}
              />
            </Suspense>
          )}
        </div>
      </section>
    </div>
  );
}
