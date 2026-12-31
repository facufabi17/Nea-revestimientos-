// Tipos estrictos para el catálogo digital de NEA Revestimientos S.R.L.

// Slugs de categorías habilitadas actualmente.
// Para sumar futuras categorías, descomentá los slugs deseados y agregá su definición en src/data/categories.ts.
export type CategorySlug =
  | "ceramicos"
  | "pisos"
  | "wall-panels"
  | "plasters";
// | "banos"
// | "piscinas"
// | "premezclas";

// Usos técnicos admitidos por cada revestimiento o piso
export type ProductUsage =
  | "Interior"
  | "Exterior"
  | "Piso"
  | "Pared"
  | "Cielorraso";

// Identificadores de íconos minimalistas para la barra de acceso rápido por categoría
export type CategoryIconName =
  | "grid"
  | "layers"
  | "columns"
  | "paintbrush"
  | "bath"
  | "waves"
  | "package";

// Especificaciones técnicas de cada producto
export interface ProductSpecifications {
  medidas?: string;
  acabado?: string;
  uso?: ProductUsage[];
  rendimiento?: string;
  presentacion?: string;
  coloresDisponibles?: string[];
}

// Modelo principal de producto del catálogo
export interface Product {
  id: string;
  codigo: string;
  nombre: string;
  slug: string;
  categoria: CategorySlug;
  subcategoria: string;
  marca?: string;
  descripcionCorta: string;
  descripcion: string;
  imagenes: string[];
  especificaciones: ProductSpecifications;
  destacado?: boolean;
  nuevo?: boolean;
}

// Modelo de categoría escalable para encabezados, navegación y grillas
export interface Category {
  slug: CategorySlug;
  nombre: string;
  tituloLineaSuperior: string;
  tituloDestacado: string;
  descripcionCorta: string;
  descripcion: string;
  notaTecnica?: string;
  imagen: string;
  icono: CategoryIconName;
  orden: number;
}

// Identificadores de las 6 líneas oficiales de Premecol Plaster
export type PlasterLineId =
  | "dur-color"
  | "forma"
  | "dur-natural"
  | "rp"
  | "paint"
  | "fondo";

// Muestra de color con fotografía real de textura o tono hexadecimal
export interface PlasterColorSwatch {
  nombre: string;
  slug: string;
  imagen?: string;
  hex: string;
}

// Versión / granulometría / textura dentro de una línea de Premecol Plaster
export interface PlasterVersion {
  id: string;
  nombre: string;
  etiquetaCorta: string;
  descripcion: string;
  imagenDestacada: string;
  colores: PlasterColorSwatch[];
}

// Modelo completo de cada una de las 6 líneas de Premecol Plaster
export interface PlasterLine {
  id: PlasterLineId;
  productSlug: string;
  codigo: string;
  nombre: string;
  nombreCorto: string;
  familia: string;
  etiquetaHero: string;
  descripcionCorta: string;
  descripcion: string;
  envase: string;
  imagenPortada: string;
  obras: string[];
  versiones: PlasterVersion[];
  // Indica si cada versión posee fotos individuales de textura por color (ej. Dur Color Liso vs Labrado)
  coloresPropiosPorVersion?: boolean;
  sistemaTintometrico: boolean;
  notaColores?: string;
  fichaTecnicaUrl: string;
  aplicacion: string;
  soportes: string;
  terminacion: string;
  especificaciones: ProductSpecifications;
  destacado?: boolean;
  nuevo?: boolean;
}
