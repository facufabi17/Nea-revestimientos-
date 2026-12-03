"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Layers, ShieldCheck } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { buildProductWhatsAppUrl } from "@/config/site";
import { getColorSwatchHex } from "@/lib/catalog";
import type { Category, Product } from "@/types/catalog";

// Panel derecho interactivo de la ficha de producto:
// SKU copiable con un clic, selector visual de variantes/colores, CTA WhatsApp prearmado y tabla técnica.

export interface ProductPurchasePanelProps {
  product: Product;
  category: Category;
}

export function ProductPurchasePanel({
  product,
  category,
}: ProductPurchasePanelProps) {
  const colors = product.especificaciones.coloresDisponibles ?? [];
  const [selectedColor, setSelectedColor] = useState<string | undefined>(
    colors[0]
  );
  const [copiedSku, setCopiedSku] = useState(false);

  const whatsappUrl = buildProductWhatsAppUrl({
    nombre: product.nombre,
    codigo: product.codigo,
    colorSeleccionado: selectedColor,
  });

  async function handleCopySku() {
    try {
      await navigator.clipboard.writeText(product.codigo);
      setCopiedSku(true);
      window.setTimeout(() => setCopiedSku(false), 2000);
    } catch {
      // Respaldo silencioso si el navegador restringe el acceso al portapapeles
      setCopiedSku(false);
    }
  }

  // Filas de especificaciones técnicas presentes en el producto
  const specRows: Array<{ label: string; value: string }> = [
    ...(product.especificaciones.medidas
      ? [{ label: "Medidas / Granulometría", value: product.especificaciones.medidas }]
      : []),
    ...(product.especificaciones.acabado
      ? [{ label: "Acabado", value: product.especificaciones.acabado }]
      : []),
    ...(product.especificaciones.rendimiento
      ? [{ label: "Rendimiento", value: product.especificaciones.rendimiento }]
      : []),
    ...(product.especificaciones.presentacion
      ? [{ label: "Presentación", value: product.especificaciones.presentacion }]
      : []),
    ...(product.marca ? [{ label: "Marca", value: product.marca }] : []),
    { label: "Línea / Subcategoría", value: product.subcategoria },
  ];

  return (
    <div className="flex flex-col">
      {/* Categoría, marca y SKU copiable */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/catalogo/${category.slug}`}
            className="bg-brand-charcoal px-2.5 py-1 font-medium tracking-wide text-white transition-colors hover:bg-brand-cyan"
          >
            {category.nombre}
          </Link>
          <span className="font-medium text-brand-cyan">
            {product.subcategoria}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopySku}
          title="Copiar código SKU"
          className="inline-flex items-center gap-1.5 border border-brand-border bg-brand-stone/80 px-2.5 py-1 font-mono text-xs font-medium text-brand-charcoal transition-colors hover:border-brand-cyan hover:text-brand-cyan"
        >
          <span>SKU: {product.codigo}</span>
          {copiedSku ? (
            <Check className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          )}
          <span className="sr-only">
            {copiedSku ? "Código copiado" : "Copiar código SKU"}
          </span>
        </button>
      </div>

      {copiedSku && (
        <p className="mt-1 text-right text-[11px] font-medium text-brand-cyan">
          Código {product.codigo} copiado al portapapeles
        </p>
      )}

      {/* Título y descripción */}
      <h1 className="mt-4 font-display text-3xl font-medium tracking-tight text-brand-ink sm:text-4xl">
        {product.nombre}
      </h1>

      {product.marca && (
        <p className="mt-1 text-sm text-zinc-500">
          Marca:{" "}
          <span className="font-medium text-brand-ink">{product.marca}</span>
        </p>
      )}

      <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
        {product.descripcion}
      </p>

      {/* Badges de uso */}
      {product.especificaciones.uso && product.especificaciones.uso.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
            Apto:
          </span>
          {product.especificaciones.uso.map((uso) => (
            <span
              key={uso}
              className="border border-brand-border bg-brand-stone px-2.5 py-1 text-xs font-medium text-brand-ink"
            >
              {uso}
            </span>
          ))}
        </div>
      )}

      {/* Selector visual de variantes / colores */}
      {colors.length > 0 && (
        <div className="mt-6 border-t border-brand-border pt-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Colores / Variantes disponibles
            </span>
            {selectedColor && (
              <span className="text-xs font-semibold text-brand-ink">
                {selectedColor}
              </span>
            )}
          </div>

          <div
            className="mt-3 flex flex-wrap gap-2.5"
            role="radiogroup"
            aria-label="Seleccionar color o variante"
          >
            {colors.map((color) => {
              const isSelected = selectedColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedColor(color)}
                  className={[
                    "inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-all",
                    isSelected
                      ? "border-brand-cyan bg-brand-cyan-soft text-brand-ink ring-1 ring-brand-cyan"
                      : "border-brand-border bg-white text-zinc-700 hover:border-brand-charcoal",
                  ].join(" ")}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                    style={{ backgroundColor: getColorSwatchHex(color) }}
                    aria-hidden="true"
                  />
                  <span>{color}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            Al consultar por WhatsApp se incluirá automáticamente la variante
            seleccionada y el código SKU.
          </p>
        </div>
      )}

      {/* Botón principal de consulta WhatsApp */}
      <div className="mt-7 space-y-3">
        <WhatsAppButton
          href={whatsappUrl}
          variant="cyan"
          size="lg"
          fullWidth
          label="Consultar por WhatsApp"
        />
        <div className="flex items-start gap-2.5 bg-brand-stone px-4 py-3 text-xs text-zinc-600">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan"
            aria-hidden="true"
          />
          <p>
            Calculamos la cantidad exacta de cajas o baldes según los m² de tu
            obra y te asesoramos sobre adhesivos, colocación y tiempos de
            entrega.
          </p>
        </div>
      </div>

      {/* Tabla de especificaciones técnicas */}
      <div className="mt-8 border-t border-brand-border pt-6">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold tracking-wider text-brand-ink uppercase">
            Especificaciones técnicas
          </h2>
        </div>

        <dl className="mt-4 divide-y divide-brand-border border border-brand-border bg-white">
          {specRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-12 sm:gap-4"
            >
              <dt className="text-xs font-medium text-zinc-500 sm:col-span-5">
                {row.label}
              </dt>
              <dd className="text-xs font-medium text-brand-ink sm:col-span-7 sm:text-sm">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
