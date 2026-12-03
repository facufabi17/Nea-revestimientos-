import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, Info } from "lucide-react";
import { CatalogFilters } from "@/components/CatalogFilters";
import { CategoryPills } from "@/components/CategoryPills";
import {
  getAllCategories,
  getAllProducts,
  getCategoryBySlug,
  getProductCountByCategory,
  getProductsByCategory,
} from "@/lib/catalog";
import type { CategorySlug } from "@/types/catalog";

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

  const allCategories = getAllCategories();
  const allProducts = getAllProducts();
  const categoryProducts = getProductsByCategory(category.slug);

  const productCounts = allCategories.reduce(
    (acc, cat) => {
      acc[cat.slug] = getProductCountByCategory(cat.slug);
      return acc;
    },
    {} as Record<CategorySlug, number>
  );

  return (
    <div className="bg-white">
      {/* Encabezado de categoría con bloque gráfico celeste */}
      <section className="border-b border-brand-border bg-brand-stone py-10 sm:py-14">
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

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
                Categoría · {category.nombre}
              </p>
              <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-brand-ink sm:text-5xl">
                <span className="block">{category.tituloLineaSuperior}</span>
                <span className="mt-2 inline-block bg-brand-cyan px-3 py-0.5 text-white">
                  {category.tituloDestacado}
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base">
                {category.descripcion}
              </p>
            </div>

            <div className="lg:col-span-4 lg:text-right">
              <span className="inline-block border border-brand-border bg-white px-4 py-2 text-xs font-medium text-zinc-600">
                <strong className="font-display text-base font-semibold text-brand-ink">
                  {categoryProducts.length}
                </strong>{" "}
                {categoryProducts.length === 1
                  ? "material disponible"
                  : "materiales disponibles"}
              </span>
            </div>
          </div>

          {/* Nota explicativa destacada (clave para categorías técnicas como Plasters) */}
          {category.notaTecnica && (
            <div className="mt-6 flex items-start gap-3 border-l-4 border-brand-cyan bg-brand-cyan-soft/75 px-4 py-3.5 text-sm text-brand-ink">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{category.notaTecnica}</p>
            </div>
          )}
        </div>
      </section>

      {/* Navegación rápida entre categorías */}
      <section className="border-b border-brand-border bg-white py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CategoryPills
            categories={allCategories}
            productCounts={productCounts}
            activeSlug={category.slug}
            showAllOption
            totalProducts={allProducts.length}
          />
        </div>
      </section>

      {/* Filtros interactivos acotados a la categoría actual */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
        </div>
      </section>
    </div>
  );
}
