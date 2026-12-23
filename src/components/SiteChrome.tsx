"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import type { Category, Product } from "@/types/catalog";

// Envuelve el sitio público con Navbar y Footer, pero oculta el chrome público
// en la aplicación PWA privada de repartos (/envios) para experiencia standalone limpia.

interface SiteChromeProps {
  categories: Category[];
  products: Product[];
  children: React.ReactNode;
}

export function SiteChrome({
  categories,
  products,
  children,
}: SiteChromeProps) {
  const pathname = usePathname();
  const esAppEnvios =
    pathname === "/envios" || pathname?.startsWith("/envios/");

  if (esAppEnvios) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar categories={categories} products={products} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
