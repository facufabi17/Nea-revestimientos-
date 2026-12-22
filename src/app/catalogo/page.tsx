import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { CatalogFilters } from "@/components/CatalogFilters";
import { getAllCategories, getAllProducts } from "@/lib/catalog";

// Página del catálogo general (/catalogo) con filtros interactivos

export const metadata: Metadata = {
  title: "Catálogo Digital Completo",
  description:
    "Explorá todo el catálogo de NEA Revestimientos S.R.L.: cerámicos, porcelanatos, pisos vinílicos SPC, wall panels acústicos y plasters minerales.",
};

export default function CatalogPage() {
  const categories = getAllCategories();
  const products = getAllProducts();

  return (
    <div className="bg-white">
      {/* Encabezado arquitectónico del catálogo */}
      <section className="border-b border-brand-border bg-brand-stone py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Ruta de navegación"
            className="flex items-center gap-1.5 text-xs text-zinc-500"
          >
            <Link href="/" className="transition-colors hover:text-brand-cyan">
              Inicio
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-brand-ink">Catálogo</span>
          </nav>

          <div className="mt-5 max-w-3xl">
            <h1 className="font-display text-3xl font-medium leading-tight text-brand-ink sm:text-5xl">
              <span className="block">Materiales de obra.</span>
              <span className="mt-2 inline-block bg-brand-cyan px-3 py-0.5 text-white">
                Catálogo digital.
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
              Buscá por nombre, código SKU, acabado, marca o uso para encontrar
              el material ideal para tu obra.
            </p>
          </div>
        </div>
      </section>

      {/* Filtros y listado */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="border border-brand-border bg-brand-stone/50 p-10 text-center text-sm text-zinc-500">
                Cargando catálogo...
              </div>
            }
          >
            <CatalogFilters products={products} categories={categories} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
