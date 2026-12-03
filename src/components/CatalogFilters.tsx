"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { categoryMap } from "@/data/categories";
import { extractFilterOptions, normalizeText } from "@/lib/catalog";
import type { Category, CategorySlug, Product, ProductUsage } from "@/types/catalog";

// Panel interactivo de búsqueda, facetas técnicas y grilla filtrable para el catálogo

export interface CatalogFiltersProps {
  products: Product[];
  categories?: Category[];
  /** Si se pasa una categoría fija, oculta el selector de categoría general */
  lockedCategory?: CategorySlug;
}

export function CatalogFilters({
  products,
  categories = [],
  lockedCategory,
}: CatalogFiltersProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | "">(
    lockedCategory ?? ""
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [selectedUsage, setSelectedUsage] = useState<ProductUsage | "">("");
  const [selectedFinish, setSelectedFinish] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [onlyNew, setOnlyNew] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "compact">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Productos base acotados por categoría si el usuario eligió una en el catálogo general
  const scopedByCategory = useMemo(() => {
    const activeCat = lockedCategory ?? selectedCategory;
    if (!activeCat) return products;
    return products.filter((p) => p.categoria === activeCat);
  }, [products, lockedCategory, selectedCategory]);

  // Opciones dinámicas de filtros derivadas del conjunto actual
  const filterOptions = useMemo(
    () => extractFilterOptions(scopedByCategory),
    [scopedByCategory]
  );

  // Resultado final filtrado
  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeText(searchTerm);

    return scopedByCategory.filter((product) => {
      if (normalizedQuery) {
        const searchable = normalizeText(
          `${product.nombre} ${product.codigo} ${product.marca ?? ""} ${product.subcategoria} ${product.descripcionCorta} ${(product.especificaciones.coloresDisponibles ?? []).join(" ")}`
        );
        if (!searchable.includes(normalizedQuery)) return false;
      }

      if (selectedSubcategory && product.subcategoria !== selectedSubcategory) {
        return false;
      }

      if (
        selectedUsage &&
        !(product.especificaciones.uso ?? []).includes(selectedUsage)
      ) {
        return false;
      }

      if (
        selectedFinish &&
        product.especificaciones.acabado !== selectedFinish
      ) {
        return false;
      }

      if (selectedBrand && product.marca !== selectedBrand) {
        return false;
      }

      if (onlyNew && !product.nuevo) {
        return false;
      }

      return true;
    });
  }, [
    scopedByCategory,
    searchTerm,
    selectedSubcategory,
    selectedUsage,
    selectedFinish,
    selectedBrand,
    onlyNew,
  ]);

  const activeFiltersCount = [
    !lockedCategory && selectedCategory,
    selectedSubcategory,
    selectedUsage,
    selectedFinish,
    selectedBrand,
    onlyNew,
  ].filter(Boolean).length;

  function clearAllFilters() {
    setSearchTerm("");
    if (!lockedCategory) setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedUsage("");
    setSelectedFinish("");
    setSelectedBrand("");
    setOnlyNew(false);
  }

  function handleCategoryChange(nextCategory: CategorySlug | "") {
    setSelectedCategory(nextCategory);
    // Restablece subcategoría y acabado para evitar combinaciones vacías entre categorías
    setSelectedSubcategory("");
    setSelectedFinish("");
  }

  return (
    <div className="space-y-6">
      {/* Barra superior: buscador por nombre/SKU, contador y selector de vista */}
      <div className="flex flex-col gap-4 border border-brand-border bg-brand-stone/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <label htmlFor="catalog-search" className="sr-only">
            Buscar por nombre, código SKU o marca
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por nombre, código SKU (ej. WP-ACU-001) o marca..."
            className="w-full border border-brand-border bg-white py-2.5 pr-9 pl-10 text-sm text-brand-ink placeholder:text-zinc-500 transition-colors focus:border-brand-cyan focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Borrar texto de búsqueda"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-brand-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          {/* Botón de filtros en mobile/tablet */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 border border-brand-border bg-white px-3.5 py-2 text-xs font-medium text-brand-ink transition-colors hover:border-brand-cyan lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-brand-cyan" />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="bg-brand-cyan px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Contador de resultados */}
          <p className="text-xs font-medium text-zinc-600" aria-live="polite">
            Mostrando{" "}
            <span className="font-semibold text-brand-ink">
              {filteredProducts.length}
            </span>{" "}
            de {products.length}{" "}
            {products.length === 1 ? "material" : "materiales"}
          </p>

          {/* Selector de vista (grilla limpia vs lista compacta) */}
          <div
            className="inline-flex border border-brand-border bg-white p-0.5"
            role="group"
            aria-label="Modo de visualización"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              title="Vista en grilla"
              className={[
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-brand-charcoal text-white"
                  : "text-zinc-600 hover:text-brand-ink",
              ].join(" ")}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Grilla</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("compact")}
              aria-pressed={viewMode === "compact"}
              title="Vista detallada"
              className={[
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors",
                viewMode === "compact"
                  ? "bg-brand-charcoal text-white"
                  : "text-zinc-600 hover:text-brand-ink",
              ].join(" ")}
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* Layout principal: panel de filtros + resultados */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Columna de filtros */}
        <aside
          aria-label="Filtros técnicos del catálogo"
          className={[
            "lg:col-span-3",
            mobileFiltersOpen ? "block" : "hidden lg:block",
          ].join(" ")}
        >
          <div className="sticky top-24 space-y-6 border border-brand-border bg-white p-5">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <h2 className="font-display text-sm font-semibold tracking-wider text-brand-ink uppercase">
                Filtrar materiales
              </h2>
              {(activeFiltersCount > 0 || searchTerm) && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-cyan transition-colors hover:text-brand-cyan-hover"
                >
                  <RotateCcw className="h-3 w-3" />
                  Limpiar
                </button>
              )}
            </div>

            {/* Filtro por categoría (solo en /catalogo general) */}
            {!lockedCategory && categories.length > 0 && (
              <div>
                <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                  Categoría
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange("")}
                    className={[
                      "border px-2.5 py-1 text-xs font-medium transition-colors",
                      selectedCategory === ""
                        ? "border-brand-charcoal bg-brand-charcoal text-white"
                        : "border-brand-border bg-brand-stone/50 text-zinc-700 hover:border-brand-cyan",
                    ].join(" ")}
                  >
                    Todas
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={[
                        "border px-2.5 py-1 text-xs font-medium transition-colors",
                        selectedCategory === cat.slug
                          ? "border-brand-cyan bg-brand-cyan text-white"
                          : "border-brand-border bg-brand-stone/50 text-zinc-700 hover:border-brand-cyan",
                      ].join(" ")}
                    >
                      {cat.nombre}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Filtro por uso (Interior / Exterior / Piso / Pared) */}
            {filterOptions.usos.length > 0 && (
              <div>
                <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                  Uso recomendado
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {filterOptions.usos.map((uso) => {
                    const isSelected = selectedUsage === uso;
                    return (
                      <button
                        key={uso}
                        type="button"
                        onClick={() =>
                          setSelectedUsage(isSelected ? "" : uso)
                        }
                        className={[
                          "border px-2.5 py-1.5 text-xs font-medium transition-colors",
                          isSelected
                            ? "border-brand-cyan bg-brand-cyan text-white"
                            : "border-brand-border bg-white text-zinc-700 hover:border-brand-cyan hover:text-brand-cyan",
                        ].join(" ")}
                      >
                        {uso}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Filtro por subcategoría */}
            {filterOptions.subcategorias.length > 0 && (
              <div>
                <label
                  htmlFor="filter-subcategory"
                  className="block text-xs font-semibold tracking-wider text-zinc-500 uppercase"
                >
                  Subcategoría
                </label>
                <select
                  id="filter-subcategory"
                  value={selectedSubcategory}
                  onChange={(event) =>
                    setSelectedSubcategory(event.target.value)
                  }
                  className="mt-2 w-full border border-brand-border bg-brand-stone/40 px-3 py-2 text-xs text-brand-ink focus:border-brand-cyan focus:bg-white focus:outline-none"
                >
                  <option value="">Todas las subcategorías</option>
                  {filterOptions.subcategorias.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Filtro por acabado */}
            {filterOptions.acabados.length > 0 && (
              <div>
                <label
                  htmlFor="filter-finish"
                  className="block text-xs font-semibold tracking-wider text-zinc-500 uppercase"
                >
                  Acabado
                </label>
                <select
                  id="filter-finish"
                  value={selectedFinish}
                  onChange={(event) => setSelectedFinish(event.target.value)}
                  className="mt-2 w-full border border-brand-border bg-brand-stone/40 px-3 py-2 text-xs text-brand-ink focus:border-brand-cyan focus:bg-white focus:outline-none"
                >
                  <option value="">Todos los acabados</option>
                  {filterOptions.acabados.map((finish) => (
                    <option key={finish} value={finish}>
                      {finish}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Filtro por marca */}
            {filterOptions.marcas.length > 0 && (
              <div>
                <label
                  htmlFor="filter-brand"
                  className="block text-xs font-semibold tracking-wider text-zinc-500 uppercase"
                >
                  Marca
                </label>
                <select
                  id="filter-brand"
                  value={selectedBrand}
                  onChange={(event) => setSelectedBrand(event.target.value)}
                  className="mt-2 w-full border border-brand-border bg-brand-stone/40 px-3 py-2 text-xs text-brand-ink focus:border-brand-cyan focus:bg-white focus:outline-none"
                >
                  <option value="">Todas las marcas</option>
                  {filterOptions.marcas.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Toggle lanzamientos */}
            <label className="flex cursor-pointer items-center justify-between border-t border-brand-border pt-4">
              <span className="text-xs font-medium text-brand-ink">
                Solo lanzamientos nuevos
              </span>
              <input
                type="checkbox"
                checked={onlyNew}
                onChange={(event) => setOnlyNew(event.target.checked)}
                className="h-4 w-4 accent-brand-cyan"
              />
            </label>
          </div>
        </aside>

        {/* Columna de resultados */}
        <div className="lg:col-span-9">
          {/* Chips de filtros activos */}
          {(activeFiltersCount > 0 || searchTerm.trim()) && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {searchTerm.trim() && (
                <FilterChip
                  label={`Búsqueda: "${searchTerm.trim()}"`}
                  onRemove={() => setSearchTerm("")}
                />
              )}
              {!lockedCategory && selectedCategory && (
                <FilterChip
                  label={categoryMap[selectedCategory].nombre}
                  onRemove={() => handleCategoryChange("")}
                />
              )}
              {selectedSubcategory && (
                <FilterChip
                  label={selectedSubcategory}
                  onRemove={() => setSelectedSubcategory("")}
                />
              )}
              {selectedUsage && (
                <FilterChip
                  label={`Uso: ${selectedUsage}`}
                  onRemove={() => setSelectedUsage("")}
                />
              )}
              {selectedFinish && (
                <FilterChip
                  label={selectedFinish}
                  onRemove={() => setSelectedFinish("")}
                />
              )}
              {selectedBrand && (
                <FilterChip
                  label={`Marca: ${selectedBrand}`}
                  onRemove={() => setSelectedBrand("")}
                />
              )}
              {onlyNew && (
                <FilterChip
                  label="Lanzamientos"
                  onRemove={() => setOnlyNew(false)}
                />
              )}
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
                  : "flex flex-col gap-4"
              }
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  layout={viewMode}
                />
              ))}
            </div>
          ) : (
            <div className="border border-brand-border bg-brand-stone/60 px-6 py-16 text-center">
              <p className="font-display text-xl font-medium text-brand-ink">
                No encontramos materiales con esos filtros
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
                Probá quitando alguno de los filtros activos o consultanos por
                WhatsApp: trabajamos líneas y pedidos especiales directamente
                con fábrica.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="border border-brand-charcoal bg-brand-charcoal px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-ink"
                >
                  Restablecer filtros
                </button>
                <WhatsAppButton
                  variant="outline"
                  size="md"
                  label="Consultar material a pedido"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Chip removible para mostrar facetas activas
function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 border border-brand-cyan/30 bg-brand-cyan-soft px-2.5 py-1 text-xs font-medium text-brand-ink">
      <span>{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Quitar filtro ${label}`}
        className="text-brand-charcoal transition-colors hover:text-brand-cyan"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
