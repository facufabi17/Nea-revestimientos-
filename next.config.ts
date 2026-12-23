import type { NextConfig } from "next";

// Configuración principal de Next.js optimizada para deploy en Vercel
const nextConfig: NextConfig = {
  images: {
    // Soporte optimizado para imágenes modernas (incluyendo WebP locales y remotas)
    formats: ["image/avif", "image/webp"],
    // Calidades habilitadas para preservar máxima nitidez en texturas minerales y fotografías de obra
    qualities: [75, 90, 95],
    // Patrones remotos habilitados para proveedores de almacenamiento y prototipado
    remotePatterns: [
      {
        // Cloudinary
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        // Cloudflare R2 (dominios públicos .r2.dev)
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        // Cloudflare R2 (buckets directos)
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        // Supabase Storage
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        // Unsplash (placeholders fotográficos iniciales)
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        // Unsplash Plus
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
    ],
  },
  // Headers dedicados para el Service Worker y Manifest de la PWA privada /envios
  async headers() {
    return [
      {
        source: "/envios-sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/envios",
          },
        ],
      },
      {
        source: "/envios-manifest.webmanifest",
        headers: [
          {
            key: "Content-Type",
            value: "application/manifest+json; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
