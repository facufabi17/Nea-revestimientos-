import type { NextConfig } from "next";

// Configuración principal de Next.js optimizada para deploy en Vercel
const nextConfig: NextConfig = {
  images: {
    // Soporte optimizado para imágenes modernas (incluyendo WebP locales y remotas)
    formats: ["image/avif", "image/webp"],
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
};

export default nextConfig;
