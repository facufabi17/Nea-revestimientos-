import type { Category, CategorySlug } from "@/types/catalog";

// Categorías activas del catálogo digital de NEA Revestimientos S.R.L.
// Para sumar nuevas categorías en el futuro, habilitá su slug en src/types/catalog.ts
// y descomentá (o agregá) su bloque correspondiente al final de este archivo.

export const categories: Category[] = [
  {
    slug: "ceramicos",
    nombre: "Cerámicos",
    tituloLineaSuperior: "Paredes con carácter.",
    tituloDestacado: "Textura arquitectónica.",
    descripcionCorta:
      "Revestimientos cerámicos, porcelanatos de muro y placas minerales decorativas.",
    descripcion:
      "Selección curada de revestimientos cerámicos, porcelanatos rectificados y placas símil piedra natural pensadas para muros interiores, fachadas y zonas húmedas. Relieves sutiles y acabados minerales que elevan cualquier proyecto.",
    imagen: "/images/productos/travertino-raw-obra.webp",
    icono: "grid",
    orden: 1,
  },
  {
    slug: "pisos",
    nombre: "Pisos",
    tituloLineaSuperior: "La base del espacio.",
    tituloDestacado: "Resistencia y diseño.",
    descripcionCorta:
      "Porcelanatos técnicos, pisos vinílicos SPC, flotantes y superficies de alto tránsito.",
    descripcion:
      "Soluciones en pisos para arquitectura residencial y comercial: porcelanatos rectificados de gran formato, pisos vinílicos rígidos SPC 100% resistentes al agua y líneas símil madera antideslizantes para galerías y exteriores.",
    imagen: "/images/productos/porcelanato-hormigon-urbano-obra.webp",
    icono: "layers",
    orden: 2,
  },
  {
    slug: "wall-panels",
    nombre: "Wall Panels",
    tituloLineaSuperior: "Un cambio de pared.",
    tituloDestacado: "Una nueva atmósfera.",
    descripcionCorta:
      "Paneles listonados, wood acústico y revestimientos decorativos en relieve.",
    descripcion:
      "Paneles listonados en madera con base acústica fonoabsorbente y perfiles WPC de última generación. Aportan calidez, ritmo vertical y confort sonoro con una instalación limpia, rápida y sin obra húmeda.",
    imagen: "/images/productos/wood-acustico-roble-obra.webp",
    icono: "columns",
    orden: 3,
  },
  {
    slug: "plasters",
    nombre: "Plasters",
    tituloLineaSuperior: "Color y textura mineral.",
    tituloDestacado: "Alternativa a la pintura.",
    descripcionCorta:
      "Revestimientos texturados de capa fina Premecol: Dur Color, Dur Natural, Forma, RP, Paint y Fondo Color.",
    descripcion:
      "Revestimientos texturados de capa fina (espesores entre 1 y 3 mm) que representan el paso final sobre revoques impermeabilizados y nivelados. Corrigen imperfecciones, aportan color incorporado y ofrecen terminaciones continuas para interiores y fachadas en 21 colores estándar y más de 1.000 tonos con sistema tintométrico PlasterCOLOR.",
    notaTecnica:
      "¿Qué es un Plaster? Es un revestimiento acrílico o símil piedra listo para aplicar a llana, rodillo o soplete que reemplaza revoque fino y pintura en un solo paso. Toda la línea Premecol Plaster cuenta con catálogo estándar de 21 colores, sistema tintométrico PlasterCOLOR (+1.000 tonos) y base previa Fondo Color.",
    imagen: "/images/plasters/dur-natural-obra.webp",
    icono: "paintbrush",
    orden: 4,
  },
];

/* ============================================================================
 * CATEGORÍAS FUTURAS — Listas para activar cuando se incorporen al catálogo
 * ============================================================================
 * 1) Descomentá los slugs deseados en src/types/catalog.ts
 * 2) Mové el bloque correspondiente dentro del array `categories`
 *
 * {
 *   slug: "banos",
 *   nombre: "Baños",
 *   tituloLineaSuperior: "Diseño funcional.",
 *   tituloDestacado: "Espacios de bienestar.",
 *   descripcionCorta: "Griferías, sanitarios, vanitorys y revestimientos para zonas húmedas.",
 *   descripcion: "Equipamiento integral y terminaciones contemporáneas diseñadas para baños residenciales y proyectos hoteleros.",
 *   imagen: "/images/categorias/banos.webp",
 *   icono: "bath",
 *   orden: 5,
 * },
 * {
 *   slug: "piscinas",
 *   nombre: "Piscinas",
 *   tituloLineaSuperior: "Arquitectura exterior.",
 *   tituloDestacado: "Superficies atérmicas.",
 *   descripcionCorta: "Venecitas, porcelanatos para pileta y bordes atérmicos antideslizantes.",
 *   descripcion: "Revestimientos especiales resistentes a químicos, radiación UV y tránsito húmedo continuo.",
 *   imagen: "/images/categorias/piscinas.webp",
 *   icono: "waves",
 *   orden: 6,
 * },
 * {
 *   slug: "premezclas",
 *   nombre: "Premezclas",
 *   tituloLineaSuperior: "Base técnica segura.",
 *   tituloDestacado: "Desempeño en obra.",
 *   descripcionCorta: "Adhesivos cementicios, pastinas impermeables, niveladores y selladores.",
 *   descripcion: "Sistemas de colocación y fijación técnica para garantizar la durabilidad de porcelanatos, placas de gran formato y revestimientos.",
 *   imagen: "/images/categorias/premezclas.webp",
 *   icono: "package",
 *   orden: 7,
 * },
 */

// Mapa auxiliar para búsquedas rápidas por slug
export const categoryMap: Record<CategorySlug, Category> = categories.reduce(
  (acc, category) => {
    acc[category.slug] = category;
    return acc;
  },
  {} as Record<CategorySlug, Category>
);
