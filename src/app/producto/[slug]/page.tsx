import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { PlasterProductView } from "@/components/PlasterProductView";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductPurchasePanel } from "@/components/ProductPurchasePanel";
import { categoryMap } from "@/data/categories";
import { getPlasterLineByProductSlug } from "@/data/plasters";
import {
  getAllProducts,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/catalog";

// Ficha técnica de producto pre-generada estáticamente (SSG): /producto/[slug]

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

// Pre-generación estática de cada ficha de producto para Vercel
export function generateStaticParams() {
  return getAllProducts().map((product) => ({
    slug: product.slug,
  }));
}

// Metadata SEO y OpenGraph dinámica por producto
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    return {
      title: "Producto no encontrado",
    };
  }

  const category = categoryMap[product.categoria];
  const primaryImage = product.imagenes[0] ?? "/images/hero-showroom.webp";

  return {
    title: `${product.nombre} (${product.codigo})`,
    description: `${product.descripcionCorta} Categoría ${category.nombre}. Consultá stock y asesoramiento en NEA Revestimientos S.R.L.`,
    openGraph: {
      title: `${product.nombre} — Cód. ${product.codigo} | NEA Revestimientos`,
      description: product.descripcionCorta,
      images: [
        {
          url: primaryImage,
          alt: `${product.nombre} — NEA Revestimientos`,
        },
      ],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const category = categoryMap[product.categoria];
  const plasterLine = getPlasterLineByProductSlug(product.slug);
  const relatedProducts = getRelatedProducts(product, 3);

  return (
    <div className="bg-white">
      {/* Barra superior de breadcrumbs */}
      <div className="border-b border-brand-border bg-brand-stone/70 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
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
            <Link
              href={`/catalogo/${category.slug}`}
              className="transition-colors hover:text-brand-cyan"
            >
              {category.nombre}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-brand-ink">{product.nombre}</span>
          </nav>

          <Link
            href={`/catalogo/${category.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-charcoal transition-colors hover:text-brand-cyan"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver a {category.nombre}</span>
          </Link>
        </div>
      </div>

      {/* Cuerpo principal de la ficha técnica */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {plasterLine ? (
            <PlasterProductView line={plasterLine} category={category} />
          ) : (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Galería interactiva con lightbox */}
              <div className="lg:col-span-7">
                <ProductGallery
                  images={product.imagenes}
                  productName={product.nombre}
                  isNew={product.nuevo}
                />
              </div>

              {/* Datos técnicos, selector de colores y CTA WhatsApp */}
              <div className="lg:col-span-5">
                <ProductPurchasePanel product={product} category={category} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Productos relacionados de la misma categoría */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-brand-border bg-brand-stone py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
                  También te puede interesar
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-medium text-brand-ink sm:text-3xl">
                  Más materiales en {category.nombre}
                </h2>
              </div>
              <Link
                href={`/catalogo/${category.slug}`}
                className="text-xs font-semibold tracking-wider text-brand-ink uppercase transition-colors hover:text-brand-cyan"
              >
                Ver toda la categoría →
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
