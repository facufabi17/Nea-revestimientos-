import Link from "next/link";
import {
  Bath,
  Columns3,
  LayoutGrid,
  Layers,
  Package,
  PaintRoller,
  Sparkles,
  Waves,
} from "lucide-react";
import type { Category, CategoryIconName, CategorySlug } from "@/types/catalog";

// Barra de navegación rápida por categorías inspirada en las historias destacadas de @nearevestimientos:
// círculos gris carbón (#3D3D3D) con íconos minimalistas de trazo fino en celeste (#25B5DC).

export interface CategoryPillsProps {
  categories: Category[];
  productCounts?: Partial<Record<CategorySlug, number>>;
  activeSlug?: CategorySlug | "todos";
  showAllOption?: boolean;
  totalProducts?: number;
}

function renderCategoryIcon(icon: CategoryIconName) {
  const iconClass = "h-6 w-6 sm:h-7 sm:w-7 text-brand-cyan transition-transform duration-300 group-hover:scale-110";
  switch (icon) {
    case "grid":
      return <LayoutGrid className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "layers":
      return <Layers className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "columns":
      return <Columns3 className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "paintbrush":
      return <PaintRoller className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "bath":
      return <Bath className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "waves":
      return <Waves className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
    case "package":
      return <Package className={iconClass} strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function CategoryPills({
  categories,
  productCounts,
  activeSlug,
  showAllOption = false,
  totalProducts,
}: CategoryPillsProps) {
  return (
    <nav aria-label="Acceso rápido por categorías" className="w-full">
      <div className="no-scrollbar flex items-start justify-start gap-5 overflow-x-auto px-1 py-2 sm:justify-center sm:gap-8 md:gap-12">
        {showAllOption && (
          <Link
            href="/catalogo"
            className="group flex shrink-0 flex-col items-center gap-2.5 text-center focus-visible:outline-none"
          >
            <span
              className={[
                "flex h-16 w-16 items-center justify-center rounded-full bg-brand-charcoal transition-all duration-300 sm:h-[74px] sm:w-[74px]",
                activeSlug === "todos"
                  ? "ring-2 ring-brand-cyan ring-offset-2 ring-offset-white"
                  : "ring-2 ring-transparent group-hover:ring-brand-cyan group-hover:ring-offset-2 group-hover:ring-offset-white",
              ].join(" ")}
            >
              <Sparkles
                className="h-6 w-6 text-brand-cyan transition-transform duration-300 group-hover:scale-110 sm:h-7 sm:w-7"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
            <span className="flex flex-col items-center">
              <span
                className={[
                  "font-display text-sm font-medium tracking-wide transition-colors",
                  activeSlug === "todos"
                    ? "text-brand-cyan"
                    : "text-brand-ink group-hover:text-brand-cyan",
                ].join(" ")}
              >
                Todo el catálogo
              </span>
              {typeof totalProducts === "number" && (
                <span className="text-[11px] text-zinc-500">
                  {totalProducts} materiales
                </span>
              )}
            </span>
          </Link>
        )}

        {categories.map((category) => {
          const isActive = activeSlug === category.slug;
          const count = productCounts?.[category.slug];

          return (
            <Link
              key={category.slug}
              href={`/catalogo/${category.slug}`}
              className="group flex shrink-0 flex-col items-center gap-2.5 text-center focus-visible:outline-none"
            >
              <span
                className={[
                  "flex h-16 w-16 items-center justify-center rounded-full bg-brand-charcoal transition-all duration-300 sm:h-[74px] sm:w-[74px]",
                  isActive
                    ? "ring-2 ring-brand-cyan ring-offset-2 ring-offset-white"
                    : "ring-2 ring-transparent group-hover:ring-brand-cyan group-hover:ring-offset-2 group-hover:ring-offset-white",
                ].join(" ")}
              >
                {renderCategoryIcon(category.icono)}
              </span>

              <span className="flex flex-col items-center">
                <span
                  className={[
                    "font-display text-sm font-medium tracking-wide transition-colors",
                    isActive
                      ? "text-brand-cyan"
                      : "text-brand-ink group-hover:text-brand-cyan",
                  ].join(" ")}
                >
                  {category.nombre}
                </span>
                {typeof count === "number" && (
                  <span className="text-[11px] text-zinc-500">
                    {count} {count === 1 ? "material" : "materiales"}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
