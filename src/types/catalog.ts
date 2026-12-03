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
export type ProductUsage = "Interior" | "Exterior" | "Piso" | "Pared";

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
