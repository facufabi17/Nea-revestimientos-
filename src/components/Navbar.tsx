"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";
import { WhatsAppButton, WhatsAppIcon } from "@/components/WhatsAppButton";
import { buildWhatsAppUrl, siteConfig } from "@/config/site";
import { categoryMap } from "@/data/categories";
import { normalizeText } from "@/lib/catalog";
import type { Category, Product } from "@/types/catalog";

// Encabezado sticky minimalista con navegación por categorías, buscador rápido (nombre/SKU/marca)
// y acceso directo a WhatsApp.

export interface NavbarProps {
  categories: Category[];
  products: Product[];
}

export function Navbar({ categories, products }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Resultados instantáneos filtrados por nombre, código SKU, marca o subcategoría
  const quickResults = useMemo(() => {
    const normalized = normalizeText(query);
    if (normalized.length < 2) return [];

    return products
      .filter((product) => {
        const haystack = normalizeText(
          `${product.nombre} ${product.codigo} ${product.marca ?? ""} ${product.subcategoria} ${categoryMap[product.categoria].nombre}`
        );
        return haystack.includes(normalized);
      })
      .slice(0, 5);
  }, [products, query]);

  // Cierra el desplegable de resultados al hacer clic fuera o presionar Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsSearchOpen(false);
        setIsMobileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/catalogo?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/catalogo");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Marca principal */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 focus-visible:outline-none"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <NeaLogo
            variant="circle"
            size={42}
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="hidden sm:block">
            <p className="font-display text-base font-semibold leading-none tracking-wide text-brand-ink">
              NEA Revestimientos
            </p>
            <p className="mt-0.5 text-[11px] tracking-wider text-zinc-500 uppercase">
              Catálogo Digital
            </p>
          </div>
        </Link>

        {/* Navegación principal (desktop) */}
        <nav
          aria-label="Categorías principales"
          className="hidden items-center gap-1 lg:flex"
        >
          <Link
            href="/catalogo"
            className={[
              "px-3 py-2 font-display text-sm font-medium transition-colors",
              pathname === "/catalogo"
                ? "text-brand-cyan"
                : "text-brand-ink hover:text-brand-cyan",
            ].join(" ")}
          >
            Catálogo
          </Link>
          {categories.map((category) => {
            const href = `/catalogo/${category.slug}`;
            const isActive = pathname === href;
            return (
              <Link
                key={category.slug}
                href={href}
                className={[
                  "relative px-3 py-2 font-display text-sm font-medium transition-colors",
                  isActive
                    ? "text-brand-cyan"
                    : "text-brand-ink hover:text-brand-cyan",
                ].join(" ")}
              >
                {category.nombre}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-0 left-3 h-0.5 bg-brand-cyan"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Búsqueda rápida y contacto directo (desktop / tablet) */}
        <div className="flex flex-1 items-center justify-end gap-3 lg:flex-initial">
          <div
            ref={searchContainerRef}
            className="relative hidden w-full max-w-[260px] md:block xl:w-72"
          >
            <form onSubmit={handleSearchSubmit} role="search">
              <label htmlFor="navbar-search" className="sr-only">
                Buscar por nombre, código SKU o marca
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  id="navbar-search"
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setIsSearchOpen(true);
                  }}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Buscar nombre, SKU o marca..."
                  className="w-full border border-brand-border bg-brand-stone/70 py-2 pr-8 pl-9 text-xs text-brand-ink placeholder:text-zinc-500 transition-colors focus:border-brand-cyan focus:bg-white focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-400 hover:text-brand-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </form>

            {/* Desplegable de sugerencias instantáneas */}
            {isSearchOpen && query.trim().length >= 2 && (
              <div className="absolute top-full right-0 left-0 z-50 mt-1.5 border border-brand-border bg-white shadow-xl">
                {quickResults.length > 0 ? (
                  <>
                    <ul className="divide-y divide-brand-border/70">
                      {quickResults.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/producto/${item.slug}`}
                            onClick={() => {
                              setIsSearchOpen(false);
                              setQuery("");
                            }}
                            className="flex items-center gap-3 p-2.5 transition-colors hover:bg-brand-stone"
                          >
                            <div className="relative h-11 w-14 shrink-0 overflow-hidden bg-brand-stone">
                              <Image
                                src={
                                  item.imagenes[0] ??
                                  "/images/hero-showroom.webp"
                                }
                                alt={item.nombre}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-display text-sm font-medium text-brand-ink">
                                {item.nombre}
                              </p>
                              <p className="truncate text-[11px] text-zinc-500">
                                <span className="font-mono font-medium text-brand-charcoal">
                                  {item.codigo}
                                </span>{" "}
                                · {categoryMap[item.categoria].nombre}
                              </p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        router.push(
                          `/catalogo?q=${encodeURIComponent(query.trim())}`
                        );
                      }}
                      className="block w-full border-t border-brand-border bg-brand-stone/60 px-3 py-2 text-center text-xs font-medium text-brand-cyan transition-colors hover:bg-brand-cyan-soft"
                    >
                      Ver todos los resultados para &ldquo;{query.trim()}&rdquo;
                    </button>
                  </>
                ) : (
                  <p className="p-4 text-center text-xs text-zinc-500">
                    No encontramos materiales para &ldquo;{query.trim()}&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="hidden sm:block">
            <WhatsAppButton
              variant="cyan"
              size="sm"
              label="WhatsApp"
              className="shrink-0"
            />
          </div>

          {/* Acceso directo a WhatsApp en pantallas pequeñas */}
          <a
            href={buildWhatsAppUrl(siteConfig.contacto.mensajeGeneralWhatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Consultar por WhatsApp"
            className="inline-flex h-10 w-10 items-center justify-center bg-brand-cyan text-white transition-colors hover:bg-brand-cyan-hover sm:hidden"
          >
            <WhatsAppIcon className="h-5 w-5" />
          </a>

          {/* Botón de menú móvil */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
            className="inline-flex h-10 w-10 items-center justify-center border border-brand-border text-brand-ink transition-colors hover:border-brand-cyan hover:text-brand-cyan lg:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Panel desplegable móvil */}
      {isMobileMenuOpen && (
        <div className="border-t border-brand-border bg-white px-4 pt-4 pb-6 shadow-lg lg:hidden">
          <form onSubmit={handleSearchSubmit} role="search" className="mb-4">
            <label htmlFor="mobile-search" className="sr-only">
              Buscar por nombre, código SKU o marca
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="mobile-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre, código SKU o marca..."
                className="w-full border border-brand-border bg-brand-stone/70 py-2.5 pr-4 pl-10 text-sm text-brand-ink placeholder:text-zinc-500 focus:border-brand-cyan focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          <nav aria-label="Menú móvil" className="flex flex-col space-y-1">
            <Link
              href="/catalogo"
              onClick={() => setIsMobileMenuOpen(false)}
              className={[
                "px-3 py-2.5 font-display text-base font-medium transition-colors",
                pathname === "/catalogo"
                  ? "bg-brand-cyan-soft text-brand-cyan"
                  : "text-brand-ink hover:bg-brand-stone",
              ].join(" ")}
            >
              Todo el catálogo
            </Link>
            {categories.map((category) => {
              const href = `/catalogo/${category.slug}`;
              const isActive = pathname === href;
              return (
                <Link
                  key={category.slug}
                  href={href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={[
                    "px-3 py-2.5 font-display text-base font-medium transition-colors",
                    isActive
                      ? "bg-brand-cyan-soft text-brand-cyan"
                      : "text-brand-ink hover:bg-brand-stone",
                  ].join(" ")}
                >
                  {category.nombre}
                </Link>
              );
            })}
          </nav>

          <div className="mt-5 border-t border-brand-border pt-4">
            <WhatsAppButton
              variant="cyan"
              size="md"
              fullWidth
              label="Consultar por WhatsApp"
            />
          </div>
        </div>
      )}
    </header>
  );
}
