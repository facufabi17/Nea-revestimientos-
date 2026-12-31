import type {
  PlasterColorSwatch,
  PlasterLine,
  Product,
} from "@/types/catalog";

// Catálogo estructurado de las 6 líneas oficiales de Premecol Plaster:
// 1) Dur Color  2) Forma  3) Dur Natural  4) RP  5) Paint  6) Fondo Color
// Imágenes en resolución nativa WebP (public/images/plasters/) y textos concisos.

// Referencia cromática para líneas sin foto individual por tono (Paint y Fondo Color)
const HEX_COLOR: Record<string, string> = {
  adobe: "#B87B5E",
  aluminio: "#C8C8C4",
  ambar: "#C99A5B",
  arena: "#D7C9B4",
  artico: "#E7E8E6",
  azabache: "#35373A",
  beige: "#D9C7AE",
  bermellon: "#9E4638",
  ceniza: "#B7B5B0",
  champagne: "#DDD2C0",
  crema: "#EAE0CE",
  "fuerza-natural": "#384B5C",
  grafito: "#585A5D",
  marfil: "#ECE5D6",
  mercurio: "#8F9194",
  negro: "#26282A",
  ocre: "#C89D5A",
  plomo: "#75787C",
  sepia: "#8B755E",
  siena: "#A26143",
  "verde-cemento": "#7D857B",
  vison: "#9D8E7E",
};

interface ColorSeed {
  slug: string;
  nombre: string;
}

const COLORES_DUR_COLOR_SEED: ColorSeed[] = [
  { slug: "marfil", nombre: "Marfil" },
  { slug: "artico", nombre: "Ártico" },
  { slug: "crema", nombre: "Crema" },
  { slug: "champagne", nombre: "Champagne" },
  { slug: "arena", nombre: "Arena" },
  { slug: "beige", nombre: "Beige" },
  { slug: "aluminio", nombre: "Aluminio" },
  { slug: "ceniza", nombre: "Ceniza" },
  { slug: "mercurio", nombre: "Mercurio" },
  { slug: "plomo", nombre: "Plomo" },
  { slug: "grafito", nombre: "Grafito" },
  { slug: "azabache", nombre: "Azabache" },
  { slug: "negro", nombre: "Negro" },
  { slug: "vison", nombre: "Visón" },
  { slug: "sepia", nombre: "Sepia" },
  { slug: "ocre", nombre: "Ocre" },
  { slug: "ambar", nombre: "Ámbar" },
  { slug: "adobe", nombre: "Adobe" },
  { slug: "siena", nombre: "Siena" },
  { slug: "bermellon", nombre: "Bermellón" },
  { slug: "fuerza-natural", nombre: "Fuerza Natural" },
];

const COLORES_FORMA_SEED: ColorSeed[] = [
  { slug: "marfil", nombre: "Marfil" },
  { slug: "artico", nombre: "Ártico" },
  { slug: "crema", nombre: "Crema" },
  { slug: "champagne", nombre: "Champagne" },
  { slug: "arena", nombre: "Arena" },
  { slug: "beige", nombre: "Beige" },
  { slug: "aluminio", nombre: "Aluminio" },
  { slug: "ceniza", nombre: "Ceniza" },
  { slug: "mercurio", nombre: "Mercurio" },
  { slug: "verde-cemento", nombre: "Verde Cemento" },
  { slug: "grafito", nombre: "Grafito" },
  { slug: "azabache", nombre: "Azabache" },
  { slug: "negro", nombre: "Negro" },
  { slug: "vison", nombre: "Visón" },
  { slug: "sepia", nombre: "Sepia" },
  { slug: "ocre", nombre: "Ocre" },
  { slug: "ambar", nombre: "Ámbar" },
  { slug: "adobe", nombre: "Adobe" },
  { slug: "siena", nombre: "Siena" },
  { slug: "bermellon", nombre: "Bermellón" },
  { slug: "fuerza-natural", nombre: "Fuerza Natural" },
];

const COLORES_RP_SEED: ColorSeed[] = [
  { slug: "marfil", nombre: "Marfil" },
  { slug: "artico", nombre: "Ártico" },
  { slug: "crema", nombre: "Crema" },
  { slug: "champagne", nombre: "Champagne" },
  { slug: "arena", nombre: "Arena" },
  { slug: "beige", nombre: "Beige" },
  { slug: "aluminio", nombre: "Aluminio" },
  { slug: "ceniza", nombre: "Ceniza" },
  { slug: "mercurio", nombre: "Mercurio" },
  { slug: "plomo", nombre: "Plomo" },
  { slug: "verde-cemento", nombre: "Verde Cemento" },
  { slug: "grafito", nombre: "Grafito" },
  { slug: "azabache", nombre: "Azabache" },
  { slug: "negro", nombre: "Negro" },
  { slug: "sepia", nombre: "Sepia" },
  { slug: "ocre", nombre: "Ocre" },
  { slug: "ambar", nombre: "Ámbar" },
  { slug: "adobe", nombre: "Adobe" },
  { slug: "siena", nombre: "Siena" },
  { slug: "bermellon", nombre: "Bermellón" },
  { slug: "fuerza-natural", nombre: "Fuerza Natural" },
];

function buildSwatches(
  seeds: ColorSeed[],
  folder?: string
): PlasterColorSwatch[] {
  return seeds.map(({ slug, nombre }) => ({
    slug,
    nombre,
    imagen: folder ? `/images/plasters/${folder}/${slug}.webp` : undefined,
    hex: HEX_COLOR[slug] ?? "#D5CFC4",
  }));
}

const SWATCHES_DUR_COLOR_LISO = buildSwatches(
  COLORES_DUR_COLOR_SEED,
  "dur-color/liso"
);
const SWATCHES_DUR_COLOR_LABRADO = buildSwatches(
  COLORES_DUR_COLOR_SEED,
  "dur-color/labrado"
);
const SWATCHES_FORMA = buildSwatches(COLORES_FORMA_SEED, "forma/colores");
const SWATCHES_RP = buildSwatches(COLORES_RP_SEED, "rp/colores");
const SWATCHES_ESTANDAR_HEX = buildSwatches(COLORES_DUR_COLOR_SEED);

const SOPORTES_RESUMEN =
  "Revoques fratasados, bloques de hormigón o HCCA, placas de yeso/cemento, steel frame o EIFS sobre base coat y revestimientos existentes.";

export const plasterLines: PlasterLine[] = [
  // 1. LÍNEA DUR COLOR
  {
    id: "dur-color",
    productSlug: "plaster-dur-color",
    codigo: "PLA-DUR-001",
    nombre: "Plaster Dur Color",
    nombreCorto: "Dur Color",
    familia: "Revestimientos especiales",
    etiquetaHero: "Con brillo mineral",
    descripcionCorta:
      "Revestimiento acrílico con destellos minerales en versiones Liso y Labrado para fachadas e interiores.",
    descripcion:
      "Revestimiento acrílico texturable con brillo mineral y extra protección hidrofugante. Ideal para fachadas y muros interiores en versiones Liso o Labrado.",
    envase: "/images/plasters/dur-color/envase.webp",
    imagenPortada: "/images/plasters/dur-color/obra-3.webp",
    obras: [
      "/images/plasters/dur-color/obra-3.webp",
      "/images/plasters/dur-color/obra-2.webp",
      "/images/plasters/dur-color/obra-4.webp",
    ],
    coloresPropiosPorVersion: true,
    versiones: [
      {
        id: "liso",
        nombre: "Dur Color Liso",
        etiquetaCorta: "Liso",
        descripcion: "Terminación suave y luminosa con finos destellos.",
        imagenDestacada: "/images/plasters/dur-color/liso-destacado.webp",
        colores: SWATCHES_DUR_COLOR_LISO,
      },
      {
        id: "labrado",
        nombre: "Dur Color Labrado",
        etiquetaCorta: "Labrado",
        descripcion: "Textura labrada con relieve sutil y acabado hidrofugante.",
        imagenDestacada: "/images/plasters/dur-color/labrado-destacado.webp",
        colores: SWATCHES_DUR_COLOR_LABRADO,
      },
    ],
    sistemaTintometrico: true,
    notaColores: "21 colores estándar + más de 1.000 tonos por sistema tintométrico.",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-Dur-Color.pdf",
    aplicacion:
      "Aplicar 2 manos con llana metálica flexible (de abajo hacia arriba), dejando secar 4 a 6 hs entre manos.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Fratasar con llana plástica en movimientos circulares suaves, limpiándola con espátula para evitar arrastres.",
    especificaciones: {
      medidas: "Versiones: Liso y Labrado (1 a 3 mm)",
      acabado: "Con brillo mineral hidrofugante",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "2 manos a llana · Secado 4 a 6 hs",
      presentacion: "Balde Premecol · 21 colores + tintométrico",
      coloresDisponibles: COLORES_DUR_COLOR_SEED.map((c) => c.nombre),
    },
    destacado: true,
    nuevo: true,
  },

  // 2. LÍNEA FORMA
  {
    id: "forma",
    productSlug: "plaster-forma",
    codigo: "PLA-FOR-001",
    nombre: "Plaster Forma",
    nombreCorto: "Forma",
    familia: "Revestimientos clásicos",
    etiquetaHero: "4 granulometrías",
    descripcionCorta:
      "Revestimiento texturable clásico en grano Fino, Entrefino, Medio y Grueso (rulato o travertino).",
    descripcion:
      "Revestimiento acrílico clásico de alta resistencia climática y flexibilidad. Se adapta a terminación Rulato (circular) o Travertino (recta) en 4 granulometrías.",
    envase: "/images/plasters/forma/envase.webp",
    imagenPortada: "/images/plasters/forma/obra-1.webp",
    obras: [
      "/images/plasters/forma/obra-1.webp",
      "/images/plasters/forma/obra-2.webp",
      "/images/plasters/forma/obra-3.webp",
      "/images/plasters/forma/obra-5.webp",
    ],
    versiones: [
      {
        id: "fino",
        nombre: "Forma Fino",
        etiquetaCorta: "Fino",
        descripcion: "Grano fino y delicado para interiores y fachadas limpias.",
        imagenDestacada: "/images/plasters/forma/textura-fino.webp",
        colores: SWATCHES_FORMA,
      },
      {
        id: "entrefino",
        nombre: "Forma Entrefino",
        etiquetaCorta: "Entrefino",
        descripcion: "Balance ideal entre suavidad y textura marcada.",
        imagenDestacada: "/images/plasters/forma/textura-entrefino.webp",
        colores: SWATCHES_FORMA,
      },
      {
        id: "medio",
        nombre: "Forma Medio",
        etiquetaCorta: "Medio",
        descripcion: "Dibujo definido en rulato o travertino para frentes.",
        imagenDestacada: "/images/plasters/forma/textura-medio.webp",
        colores: SWATCHES_FORMA,
      },
      {
        id: "grueso",
        nombre: "Forma Grueso",
        etiquetaCorta: "Grueso",
        descripcion: "Relieve arquitectónico profundo y máxima cobertura.",
        imagenDestacada: "/images/plasters/forma/textura-grueso.webp",
        colores: SWATCHES_FORMA,
      },
    ],
    sistemaTintometrico: true,
    notaColores: "4 granulometrías · 21 colores estándar + más de 1.000 tonos tintométricos.",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-Forma.pdf",
    aplicacion:
      "Dar 1 mano previa de Fondo Color sin diluir (secar 24 hs). Extender Plaster Forma con llana metálica al espesor del grano y dejar orear.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Terminar con llana plástica: movimientos circulares para Rulato o rectos para Travertino.",
    especificaciones: {
      medidas: "Fino, Entrefino, Medio y Grueso (1 a 3 mm)",
      acabado: "Texturado clásico (Rulato o Travertino)",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "Previo Fondo Color · Aplicación a llana",
      presentacion: "Balde Premecol · 21 colores + tintométrico",
      coloresDisponibles: COLORES_FORMA_SEED.map((c) => c.nombre),
    },
    destacado: true,
    nuevo: false,
  },

  // 3. LÍNEA DUR NATURAL
  {
    id: "dur-natural",
    productSlug: "plaster-dur-natural",
    codigo: "PLA-NAT-001",
    nombre: "Plaster Dur Natural",
    nombreCorto: "Dur Natural",
    familia: "Símil piedra",
    etiquetaHero: "4 tonos minerales",
    descripcionCorta:
      "Revestimiento símil piedra natural en 4 colores minerales sin entintar: Buenos Aires, Londres, Madrid y París.",
    descripcion:
      "Revestimiento acrílico de apariencia pétrea ideal para fachadas modernas y restauración. Sus 4 colores provienen directamente de los minerales naturales, sin entintado.",
    envase: "/images/plasters/dur-natural/envase.webp",
    imagenPortada: "/images/plasters/dur-natural/obra-1.webp",
    obras: [
      "/images/plasters/dur-natural/obra-1.webp",
      "/images/plasters/dur-natural/obra-3.webp",
      "/images/plasters/dur-natural/obra-2.webp",
    ],
    versiones: [
      {
        id: "simil-piedra",
        nombre: "Símil Piedra Natural",
        etiquetaCorta: "Minerales puros",
        descripcion: "Color 100% mineral sin pigmentación artificial.",
        imagenDestacada:
          "/images/plasters/dur-natural/colores/buenos-aires.webp",
        colores: [
          {
            slug: "buenos-aires",
            nombre: "Buenos Aires",
            imagen: "/images/plasters/dur-natural/colores/buenos-aires.webp",
            hex: "#8D8A84",
          },
          {
            slug: "londres",
            nombre: "Londres",
            imagen: "/images/plasters/dur-natural/colores/londres.webp",
            hex: "#E4E1DA",
          },
          {
            slug: "madrid",
            nombre: "Madrid",
            imagen: "/images/plasters/dur-natural/colores/madrid.webp",
            hex: "#C3C0B8",
          },
          {
            slug: "paris",
            nombre: "París",
            imagen: "/images/plasters/dur-natural/colores/paris.webp",
            hex: "#CFC3AE",
          },
        ],
      },
    ],
    sistemaTintometrico: false,
    notaColores: "4 tonos pétreos determinados por sus minerales naturales (sin entintar).",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-Dur-Natural.pdf",
    aplicacion:
      "Aplicar 1 mano de Fondo Color (secar 24 hs). Extender Dur Natural con llana metálica en 2 manos para óptimo acabado.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Dar terminación con llana plástica en giros suaves con mínima presión.",
    especificaciones: {
      medidas: "Capa pétrea 1 a 3 mm · 4 tonos minerales",
      acabado: "Símil piedra natural",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "2 manos a llana sobre Fondo Color",
      presentacion: "Balde Premecol · Línea Dur Natural",
      coloresDisponibles: ["Buenos Aires", "Londres", "Madrid", "París"],
    },
    destacado: true,
    nuevo: false,
  },

  // 4. LÍNEA RP
  {
    id: "rp",
    productSlug: "plaster-rp",
    codigo: "PLA-RP-001",
    nombre: "Plaster RP",
    nombreCorto: "RP",
    familia: "Revestimientos rodillables",
    etiquetaHero: "Rodillo o soplete",
    descripcionCorta:
      "Revestimiento acrílico rodillable con fibras en 3 texturas: Clásico, Fibrado y Ultrafino.",
    descripcion:
      "Revestimiento fino mejorado con fibras de rápida aplicación a rodillo o soplete. Brinda elasticidad, resistencia a microfisuras y excelente protección climática.",
    envase: "/images/plasters/rp/envase.webp",
    imagenPortada: "/images/plasters/rp/obra-1.webp",
    obras: [
      "/images/plasters/rp/obra-1.webp",
      "/images/plasters/rp/obra-2.webp",
      "/images/plasters/rp/obra-4.webp",
      "/images/plasters/rp/obra-5.webp",
    ],
    versiones: [
      {
        id: "clasico",
        nombre: "RP Clásico",
        etiquetaCorta: "Clásico",
        descripcion: "Relieve rodillable clásico para renovación rápida.",
        imagenDestacada: "/images/plasters/rp/textura-clasico.webp",
        colores: SWATCHES_RP,
      },
      {
        id: "fibrado",
        nombre: "RP Fibrado",
        etiquetaCorta: "Fibrado",
        descripcion: "Con fibras para mayor elasticidad y control de fisuras.",
        imagenDestacada: "/images/plasters/rp/textura-fibrado.webp",
        colores: SWATCHES_RP,
      },
      {
        id: "ultrafino",
        nombre: "RP Ultrafino",
        etiquetaCorta: "Ultrafino",
        descripcion: "Textura muy suave, aplicable puro en 2 manos cruzadas.",
        imagenDestacada: "/images/plasters/rp/textura-ultrafino.webp",
        colores: SWATCHES_RP,
      },
    ],
    sistemaTintometrico: true,
    notaColores: "3 versiones · 21 colores estándar + más de 1.000 tonos tintométricos.",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-RP-Clasico.pdf",
    aplicacion:
      "Imprimar con Fondo Color o RP diluido. Aplicar en manos cruzadas con rodillo o a soplete según la versión elegida.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Dejar orear y repasar el rodillo sin carga para emparejar el grano. Trabajar por paños completos.",
    especificaciones: {
      medidas: "RP Clásico, RP Fibrado y RP Ultrafino",
      acabado: "Rodillable / Sopleteable con fibras",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "2 manos a rodillo o soplete",
      presentacion: "Balde Premecol · 21 colores + tintométrico",
      coloresDisponibles: COLORES_RP_SEED.map((c) => c.nombre),
    },
    destacado: true,
    nuevo: false,
  },

  // 5. LÍNEA PAINT
  {
    id: "paint",
    productSlug: "plaster-paint",
    codigo: "PLA-PAI-001",
    nombre: "Plaster Paint",
    nombreCorto: "Paint",
    familia: "Pintura de renovación",
    etiquetaHero: "Altamente transpirable",
    descripcionCorta:
      "Recubrimiento transpirable para renovar o repintar revestimientos texturados sin tapar su relieve.",
    descripcion:
      "Pintura acrílica altamente transpirable formulada para restaurar fachadas y revestimientos envejecidos conservando intacta su textura original.",
    envase: "/images/plasters/paint/envase.webp",
    imagenPortada: "/images/plasters/paint/obra-2.webp",
    obras: [
      "/images/plasters/paint/obra-2.webp",
      "/images/plasters/paint/obra-1.webp",
      "/images/plasters/paint/obra-3.webp",
    ],
    versiones: [
      {
        id: "renovacion",
        nombre: "Paint Renovación",
        etiquetaCorta: "Mate transpirable",
        descripcion: "Renueva el color respetando la textura original del muro.",
        imagenDestacada: "/images/plasters/paint/textura-destacada.webp",
        colores: SWATCHES_ESTANDAR_HEX,
      },
    ],
    sistemaTintometrico: true,
    notaColores: "Preparable en los 21 colores estándar y más de 1.000 tonos tintométricos.",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-Paint.pdf",
    aplicacion:
      "Sobre superficie limpia y firme, aplicar 2 manos a rodillo, pincel o soplete dejando secar 4 a 6 hs entre manos.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Acabado mate parejo y transpirable que conserva la textura preexistente.",
    especificaciones: {
      medidas: "Recubrimiento líquido de renovación",
      acabado: "Mate altamente transpirable",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "2 manos a rodillo, pincel o soplete",
      presentacion: "Balde Premecol · 21 colores + tintométrico",
      coloresDisponibles: COLORES_DUR_COLOR_SEED.map((c) => c.nombre),
    },
    destacado: false,
    nuevo: false,
  },

  // 6. LÍNEA FONDO COLOR
  {
    id: "fondo",
    productSlug: "plaster-fondo-color",
    codigo: "PLA-FON-001",
    nombre: "Plaster Fondo Color",
    nombreCorto: "Fondo Color",
    familia: "Base complementaria",
    etiquetaHero: "Imprimación al tono",
    descripcionCorta:
      "Base acrílica al tono del revestimiento que empareja absorción, mejora impermeabilidad y reduce consumo.",
    descripcion:
      "Imprimación acrílica previa lista para usar sin diluir. Homogeneiza el color y la absorción del soporte, mejorando la impermeabilidad y reduciendo consumo.",
    envase: "/images/plasters/fondo/envase.webp",
    imagenPortada: "/images/plasters/fondo/obra-1.webp",
    obras: [
      "/images/plasters/fondo/obra-1.webp",
      "/images/plasters/fondo/obra-2.webp",
      "/images/plasters/fondo/textura-destacada.webp",
    ],
    versiones: [
      {
        id: "imprimante",
        nombre: "Base Acrílica al Tono",
        etiquetaCorta: "Sin diluir",
        descripcion: "Se pigmenta al mismo color del revestimiento elegido.",
        imagenDestacada: "/images/plasters/fondo/textura-destacada.webp",
        colores: SWATCHES_ESTANDAR_HEX,
      },
    ],
    sistemaTintometrico: true,
    notaColores: "Se prepara exactamente al tono del revestimiento elegido.",
    fichaTecnicaUrl:
      "https://plaster.premecol.com.ar/wp-content/uploads/2025/03/Ficha-tecnica-Fondo-Color.pdf",
    aplicacion:
      "Homogeneizar y aplicar puro (sin diluir) en 1 mano con rodillo o pincel. Dejar secar 24 hs antes del revestimiento.",
    soportes: SOPORTES_RESUMEN,
    terminacion:
      "Verificar que el color coincida con el revestimiento final y enmascarar bordes antes de aplicar.",
    especificaciones: {
      medidas: "Imprimación previa sin diluir",
      acabado: "Base mate al tono del revestimiento",
      uso: ["Exterior", "Interior", "Pared", "Cielorraso"],
      rendimiento: "1 mano a rodillo o pincel · Secado 24 hs",
      presentacion: "Balde Premecol · Al tono elegido",
      coloresDisponibles: COLORES_DUR_COLOR_SEED.map((c) => c.nombre),
    },
    destacado: false,
    nuevo: false,
  },
];

// Mapa de acceso rápido por slug de producto (/producto/[slug])
export const plasterLineByProductSlug: Record<string, PlasterLine> =
  plasterLines.reduce(
    (acc, line) => {
      acc[line.productSlug] = line;
      return acc;
    },
    {} as Record<string, PlasterLine>
  );

export function getPlasterLineByProductSlug(
  slug: string
): PlasterLine | undefined {
  return plasterLineByProductSlug[slug];
}

// Conversión de las 6 líneas al modelo `Product` para el catálogo general y búsqueda
export const plasterProducts: Product[] = plasterLines.map((line) => ({
  id: `prod-pla-${line.id}`,
  codigo: line.codigo,
  nombre: line.nombre,
  slug: line.productSlug,
  categoria: "plasters",
  subcategoria: line.familia,
  marca: "Premecol",
  descripcionCorta: line.descripcionCorta,
  descripcion: line.descripcion,
  imagenes: [line.imagenPortada, ...line.obras.slice(1), line.envase],
  especificaciones: line.especificaciones,
  destacado: line.destacado,
  nuevo: line.nuevo,
}));
