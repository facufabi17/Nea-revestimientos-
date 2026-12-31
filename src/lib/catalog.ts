import { categories, categoryMap } from "@/data/categories";
import { products } from "@/data/products";
import type { Category, CategorySlug, Product, ProductUsage } from "@/types/catalog";

// Funciones auxiliares de consulta y filtrado sobre el catálogo escalable

export function getAllCategories(): Category[] {
  return [...categories].sort((a, b) => a.orden - b.orden);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((cat) => cat.slug === slug);
}

export function isValidCategorySlug(slug: string): slug is CategorySlug {
  return slug in categoryMap;
}

export function getAllProducts(): Product[] {
  return products;
}

export function getProductsByCategory(categoria: CategorySlug): Product[] {
  return products.filter((p) => p.categoria === categoria);
}

export function getProductCountByCategory(categoria: CategorySlug): number {
  return products.filter((p) => p.categoria === categoria).length;
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(limit = 6): Product[] {
  const destacados = products.filter((p) => p.destacado || p.nuevo);
  // Prioriza primero los que son tanto destacados como nuevos
  return [...destacados]
    .sort((a, b) => {
      const scoreA = (a.destacado ? 2 : 0) + (a.nuevo ? 1 : 0);
      const scoreB = (b.destacado ? 2 : 0) + (b.nuevo ? 1 : 0);
      return scoreB - scoreA;
    })
    .slice(0, limit);
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  const sameCategory = products.filter(
    (p) => p.categoria === product.categoria && p.id !== product.id
  );
  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }
  // Si la categoría tiene pocos ítems, completa con destacados de otras categorías
  const extras = products.filter(
    (p) =>
      p.id !== product.id &&
      p.categoria !== product.categoria &&
      Boolean(p.destacado)
  );
  return [...sameCategory, ...extras].slice(0, limit);
}

// Normaliza texto eliminando tildes y mayúsculas para búsquedas rápidas tolerantes
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export interface CatalogFilterOptions {
  subcategorias: string[];
  marcas: string[];
  acabados: string[];
  usos: ProductUsage[];
}

// Extrae las facetas disponibles a partir de un conjunto de productos
export function extractFilterOptions(items: Product[]): CatalogFilterOptions {
  const subcategorias = Array.from(
    new Set(items.map((p) => p.subcategoria))
  ).sort((a, b) => a.localeCompare(b, "es"));

  const marcas = Array.from(
    new Set(items.map((p) => p.marca).filter((m): m is string => Boolean(m)))
  ).sort((a, b) => a.localeCompare(b, "es"));

  const acabados = Array.from(
    new Set(
      items
        .map((p) => p.especificaciones.acabado)
        .filter((a): a is string => Boolean(a))
    )
  ).sort((a, b) => a.localeCompare(b, "es"));

  const usosOrden: ProductUsage[] = [
    "Interior",
    "Exterior",
    "Piso",
    "Pared",
    "Cielorraso",
  ];
  const usosPresentes = new Set(
    items.flatMap((p) => p.especificaciones.uso ?? [])
  );
  const usos = usosOrden.filter((u) => usosPresentes.has(u));

  return { subcategorias, marcas, acabados, usos };
}

// Mapeo aproximado de tonos arquitectónicos a código hexadecimal para muestras visuales de color
const colorSwatchMap: Record<string, string> = {
  "arena raw": "#D7CCB8",
  "marfil romano": "#E9E1D2",
  "gris piedra": "#A8A59E",
  "blanco vetado gris": "#F2F1EE",
  "blanco vetado oro": "#F3EFE7",
  "blanco tiza": "#F5F4F0",
  "arena suave": "#DFD4C1",
  "verde salvia": "#99A696",
  grafito: "#444649",
  "cemento claro": "#C6C5C0",
  "gris hormigon": "#8F908D",
  antracita: "#3B3D40",
  "roble nordico": "#CBB292",
  "roble miel": "#B98B56",
  "nogal ahumado": "#5E4738",
  "fresno gris": "#A59E94",
  "lapacho natural": "#8B5A3C",
  "castano tostado": "#6D432E",
  "roble gris": "#8D857B",
  "roble natural": "#C4A378",
  "nogal oscuro": "#4F3728",
  "roble ahumado": "#75604D",
  "fresno claro": "#D8C7AE",
  "nogal tabaco": "#5A3E2C",
  "teka dorado": "#A46F3F",
  "gris grafito": "#4B4D50",
  "blanco mate": "#F4F3EF",
  "arena mineral": "#CFC4B1",
  "gris cemento": "#9B9A96",
  "negro carbon": "#2A2B2E",
  "arena patagonia": "#D2C3AB",
  "blanco cal": "#F4F1EA",
  "greige urbano": "#B5AEA2",
  "terracota suave": "#C48A72",
  "piedra paris": "#DDD5C4",
  "blanco nieve": "#F8F8F6",
  "beige sahara": "#CDB99B",
  carbon: "#3A3B3D",
  "tiza natural": "#EFECE5",
  "lino crudo": "#DFD6C7",
  "humo claro": "#C9C8C3",
  "arcilla rosada": "#CEADA0",
  "oliva mineral": "#9C9E88",
  // Carta estándar oficial de 21 colores Premecol Plaster + 4 tonos Dur Natural (muestreados del catálogo PDF)
  ocre: "#D5AF68",
  sepia: "#B2987C",
  beige: "#B0A087",
  crema: "#C6BEA9",
  arena: "#BBAC8F",
  ambar: "#C1AC94",
  artico: "#D0CCC3",
  marfil: "#B0B2A7",
  aluminio: "#7C807F",
  ceniza: "#817D74",
  champagne: "#B4A69D",
  adobe: "#A79E97",
  plomo: "#70756F",
  negro: "#2B2A30",
  azabache: "#161616",
  mercurio: "#8E8C83",
  siena: "#725648",
  vison: "#5C4D44",
  "verde cemento": "#8F8C79",
  bermellon: "#6C2E24",
  "buenos aires": "#C3BEBB",
  londres: "#E4E4E4",
  madrid: "#D6D5D6",
  paris: "#D5C3B5",
};

export function getColorSwatchHex(colorName: string): string {
  const key = normalizeText(colorName);
  return colorSwatchMap[key] ?? "#CBC6BC";
}
