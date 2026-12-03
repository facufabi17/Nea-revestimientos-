import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NeaLogo } from "@/components/NeaLogo";
import { WhatsAppButton } from "@/components/WhatsAppButton";

// Página 404 sobria acorde a la identidad visual de NEA Revestimientos

export default function NotFound() {
  return (
    <section className="flex min-h-[65vh] items-center justify-center bg-brand-stone px-4 py-20">
      <div className="mx-auto max-w-lg border border-brand-border bg-white p-10 text-center">
        <div className="mx-auto flex justify-center">
          <NeaLogo variant="circle" size={64} />
        </div>
        <p className="mt-6 font-display text-xs font-semibold tracking-[0.22em] text-brand-cyan uppercase">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-brand-ink">
          Material no encontrado
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600">
          La página o producto que buscás no está disponible o cambió de ruta.
          Podés volver al catálogo digital o consultarnos directamente por
          WhatsApp.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-2 bg-brand-charcoal px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Ir al catálogo</span>
          </Link>
          <WhatsAppButton variant="outline" size="md" label="Consultar por WhatsApp" />
        </div>
      </div>
    </section>
  );
}
