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
      "Revoques finos con color incorporado, texturados y revestimientos plásticos continuos.",
    descripcion:
      "Los Plasters son revestimientos continuos y revoques finos con color incorporado en masa —una alternativa decorativa superior a la pintura convencional—. Disimulan imperfecciones, resisten la intemperie, son impermeables y logran acabados minerales de gran durabilidad.",
    notaTecnica:
      "¿Qué es un Plaster? Es un revestimiento plástico o mineral listo para aplicar a llana o rodillo que reemplaza el revoque fino y la pintura tradicional en un solo paso, brindando textura arquitectónica, elasticidad anti-fisuras y mínimo mantenimiento.",
    imagen: "/images/productos/plaster-texturado-fino-obra.webp",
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
