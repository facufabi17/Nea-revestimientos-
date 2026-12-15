import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Ruler } from "lucide-react";
import { categoryMap } from "@/data/categories";
import { getColorSwatchHex } from "@/lib/catalog";
import type { Product } from "@/types/catalog";

// Tarjeta de producto de estética showroom con preview hover hacia la segunda fotografía del material

export interface ProductCardProps {
  product: Product;
  layout?: "grid" | "compact";
}

export function ProductCard({ product, layout = "grid" }: ProductCardProps) {
  const primaryImage = product.imagenes[0] ?? "/images/hero-showroom.webp";
  const hoverImage = product.imagenes[1];
  const category = categoryMap[product.categoria];
  const colors = product.especificaciones.coloresDisponibles ?? [];

  if (layout === "compact") {
    return (
      <Link
        href={`/producto/${product.slug}`}
        className="group flex flex-col overflow-hidden border border-brand-border bg-white transition-all duration-300 hover:border-brand-charcoal/40 hover:shadow-md sm:flex-row"
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-brand-stone sm:aspect-auto sm:w-56">
          <Image
            src={primaryImage}
            alt={`${product.nombre} — ${product.subcategoria}`}
            fill
            sizes="(max-width: 640px) 100vw, 224px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {hoverImage && (
            <Image
              src={hoverImage}
              alt={`Detalle de textura de ${product.nombre}`}
              fill
              sizes="(max-width: 640px) 100vw, 224px"
              className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
          {product.nuevo && (
            <span className="absolute top-3 left-3 bg-brand-cyan px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-white uppercase">
              Nuevo
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-mono font-medium tracking-wider text-brand-charcoal">
                  {product.codigo}
                </span>
                <span aria-hidden="true">·</span>
                <span>{category.nombre}</span>
                {product.marca && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700">
                      {product.marca}
                    </span>
                  </>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-cyan opacity-80 transition-opacity group-hover:opacity-100">
                Ver ficha
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>

            <h3 className="mt-1.5 font-display text-lg font-medium text-brand-ink transition-colors group-hover:text-brand-cyan">
              {product.nombre}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-600">
              {product.descripcionCorta}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-brand-border/80 pt-3">
            {product.especificaciones.medidas && (
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
                <Ruler className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                {product.especificaciones.medidas}
              </span>
            )}
            {colors.length > 0 && (
              <div
                className="flex items-center gap-1.5"
                title={`${colors.length} tonos disponibles`}
              >
                {colors.slice(0, 4).map((color) => (
                  <span
                    key={color}
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: getColorSwatchHex(color) }}
                    aria-label={color}
                  />
                ))}
                {colors.length > 4 && (
                  <span className="text-[11px] font-medium text-zinc-500">
                    +{colors.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/producto/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden border border-brand-border bg-white transition-all duration-300 hover:border-brand-charcoal/40 hover:shadow-lg"
    >
      {/* Contenedor fotográfico con cambio suave a foto detalle en hover */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-stone">
        <Image
          src={primaryImage}
          alt={`${product.nombre} — ${product.subcategoria}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {hoverImage && (
          <Image
            src={hoverImage}
            alt={`Detalle de textura de ${product.nombre}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover opacity-0 transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
          />
        )}

        {/* Badges superiores */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {product.nuevo && (
            <span className="bg-brand-cyan px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase shadow-xs">
              Nuevo
            </span>
          )}
          <span className="bg-brand-charcoal/85 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-xs">
            {category.nombre}
          </span>
        </div>

        {/* Etiqueta sutil de vista alternativa al hacer hover si hay segunda imagen */}
        {hoverImage && (
          <span className="pointer-events-none absolute right-3 bottom-3 bg-brand-ink/75 px-2 py-0.5 text-[10px] font-medium tracking-wider text-white uppercase opacity-0 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100">
            {hoverImage.toLowerCase().includes("obra")
              ? "Ver en obra"
              : "Vista detalle"}
          </span>
        )}
      </div>

      {/* Información técnica esencial */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-medium tracking-wider text-zinc-500">
              {product.codigo}
            </span>
            {product.marca && (
              <span className="font-medium tracking-wide text-zinc-600 uppercase">
                {product.marca}
              </span>
            )}
          </div>

          <h3 className="mt-2 font-display text-lg font-medium leading-snug text-brand-ink transition-colors group-hover:text-brand-cyan">
            {product.nombre}
          </h3>

          <p className="mt-1 text-xs font-medium text-brand-cyan">
            {product.subcategoria}
          </p>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600">
            {product.descripcionCorta}
          </p>
        </div>

        <div className="mt-4 space-y-3 border-t border-brand-border/80 pt-3.5">
          {product.especificaciones.medidas && (
            <div className="flex items-center gap-1.5 text-xs text-zinc-600">
              <Ruler
                className="h-3.5 w-3.5 shrink-0 text-brand-cyan"
                aria-hidden="true"
              />
              <span className="truncate">{product.especificaciones.medidas}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {colors.length > 0 ? (
              <div
                className="flex items-center gap-1.5"
                title={`${colors.length} colores disponibles`}
              >
                {colors.slice(0, 4).map((color) => (
                  <span
                    key={color}
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: getColorSwatchHex(color) }}
                    aria-label={color}
                  />
                ))}
                {colors.length > 4 && (
                  <span className="text-[11px] font-medium text-zinc-500">
                    +{colors.length - 4}
                  </span>
                )}
              </div>
            ) : (
              <span />
            )}

            <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-brand-ink transition-colors group-hover:text-brand-cyan">
              Ver ficha
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
