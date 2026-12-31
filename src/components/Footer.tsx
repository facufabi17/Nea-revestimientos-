import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquareHeart,
} from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { siteConfig } from "@/config/site";
import { getAllCategories } from "@/lib/catalog";

// Ícono minimalista SVG de Instagram alineado al estilo de trazo fino del sitio
function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

// Pie de página institucional oscuro (#18181B) con horarios, ubicación, redes y accesos directos

export function Footer() {
  const categories = getAllCategories();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-brand-charcoal/30 bg-brand-ink text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Identidad de marca */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-3.5 focus-visible:outline-none"
            >
              <NeaLogo variant="circle" size={50} />
              <div>
                <p className="font-display text-lg font-medium tracking-wide text-white">
                  {siteConfig.nombre}
                </p>
                <p className="text-xs tracking-wide text-brand-cyan">
                  Construcción · Arquitectura
                </p>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              Expertos en materiales de construcción y revestimientos
              arquitectónicos. Asesoramiento personalizado para estudios, obras
              y remodelaciones en toda la región NEA.
            </p>

            <div className="mt-6 flex max-w-[240px] flex-col gap-2.5">
              <WhatsAppButton
                variant="cyan"
                size="sm"
                fullWidth
                message={siteConfig.contacto.mensajeVendedorWhatsapp}
                label="Chatear con vendedor"
              />
              <WhatsAppButton
                variant="light"
                size="sm"
                fullWidth
                message={siteConfig.contacto.mensajeAsesoramientoWhatsapp}
                label="Asesoramiento profesional"
              />
            </div>
          </div>

          {/* Enlaces del catálogo */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-semibold tracking-[0.18em] text-white uppercase">
              Catálogo
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/catalogo"
                  className="text-zinc-400 transition-colors hover:text-brand-cyan"
                >
                  Ver todo el catálogo
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/catalogo/${category.slug}`}
                    className="text-zinc-400 transition-colors hover:text-brand-cyan"
                  >
                    {category.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Showroom y horarios */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-semibold tracking-[0.18em] text-white uppercase">
              Showroom & Horarios
            </h3>
            <ul className="mt-4 space-y-3.5 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan"
                  aria-hidden="true"
                />
                <div>
                  <a
                    href={siteConfig.ubicacion.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-200 transition-colors hover:text-brand-cyan"
                  >
                    {siteConfig.ubicacion.direccion}
                  </a>
                  <p className="text-xs text-zinc-500">
                    {siteConfig.ubicacion.provinciaPais}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  {siteConfig.horarios.map((item) => (
                    <p key={item.dias} className="text-xs leading-relaxed">
                      <span className="font-medium text-zinc-200">
                        {item.dias}:
                      </span>{" "}
                      {item.horario}
                    </p>
                  ))}
                </div>
              </li>
            </ul>
          </div>

          {/* Redes y contacto directo */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-semibold tracking-[0.18em] text-white uppercase">
              Contacto & Redes
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-zinc-400">
              <li>
                <a
                  href={siteConfig.redes.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-zinc-200 transition-colors hover:text-brand-cyan"
                >
                  <InstagramIcon className="h-4 w-4 text-brand-cyan" />
                  <span>{siteConfig.redes.instagramHandle}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.contacto.email}`}
                  className="inline-flex items-center gap-2.5 transition-colors hover:text-brand-cyan"
                >
                  <Mail
                    className="h-4 w-4 text-brand-cyan"
                    aria-hidden="true"
                  />
                  <span>{siteConfig.contacto.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.redes.linktreeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 transition-colors hover:text-brand-cyan"
                >
                  <ExternalLink
                    className="h-4 w-4 text-brand-cyan"
                    aria-hidden="true"
                  />
                  <span>Enlaces útiles y catálogos</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bloque de encuesta de opinión (Google Forms) */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-base font-medium text-white">
              Tu experiencia nos ayuda a mejorar
            </p>
            <p className="mt-0.5 text-xs text-zinc-400">
              Contanos qué te pareció nuestra atención, el local o nuestros
              productos.
            </p>
          </div>
          <a
            href={siteConfig.contacto.encuestaOpinionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 border border-brand-cyan bg-brand-cyan/10 px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-brand-cyan"
          >
            <MessageSquareHeart
              className="h-4 w-4 text-brand-cyan transition-colors group-hover:text-white"
              aria-hidden="true"
            />
            <span>Queremos saber tu opinión</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
          </a>
        </div>

        {/* Línea legal y aclaración de showroom */}
        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {siteConfig.nombre} — Todos los derechos reservados.
          </p>
          <p>
            Imágenes ilustrativas. Consultá stock, partidas y muestras físicas
            en nuestro local.
          </p>
        </div>
      </div>
    </footer>
  );
}
