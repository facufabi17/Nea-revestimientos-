import type { Metadata } from "next";
import { Inter, Jost } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { siteConfig } from "@/config/site";
import { getAllCategories, getAllProducts } from "@/lib/catalog";
import "./globals.css";

// Tipografías oficiales de marca cargadas mediante next/font/google
const jost = Jost({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jost",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

// Metadata SEO global optimizada para despliegue en Vercel
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.nombre} | Catálogo Digital de Revestimientos`,
    template: `%s | ${siteConfig.nombre}`,
  },
  description: siteConfig.descripcionSeo,
  keywords: [
    "NEA Revestimientos",
    "revestimientos arquitectónicos",
    "cerámicos",
    "porcelanatos",
    "pisos vinílicos SPC",
    "wall panels",
    "wood acústico",
    "plasters",
    "revoques texturados",
    "materiales de construcción",
  ],
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: siteConfig.nombre,
    title: `${siteConfig.nombre} | ${siteConfig.lema}`,
    description: siteConfig.descripcionSeo,
    images: [
      {
        url: "/images/hero-showroom.webp",
        width: 1600,
        height: 900,
        alt: "Showroom arquitectónico NEA Revestimientos S.R.L.",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const categories = getAllCategories();
  const products = getAllProducts();

  return (
    <html lang="es-AR" className={`${jost.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col bg-white text-brand-ink antialiased">
        <Navbar categories={categories} products={products} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
