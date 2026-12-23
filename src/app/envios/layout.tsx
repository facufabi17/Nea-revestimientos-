import type { Metadata, Viewport } from "next";

// Layout exclusivo para la PWA privada de repartos (/envios).
// Enlaza el Web App Manifest dedicado y bloquea indexación en buscadores.

export const metadata: Metadata = {
  title: {
    absolute: "NEA Envíos — Reparto y Entregas",
  },
  description:
    "Aplicación interna de reparto y confirmación de entregas con firma digital de NEA Revestimientos S.R.L.",
  manifest: "/envios-manifest.webmanifest",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  icons: {
    icon: [
      { url: "/icons/envios-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/envios-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/envios-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    title: "NEA Envíos",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#3D3D3D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function EnviosLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-brand-stone text-brand-ink">{children}</div>
  );
}
