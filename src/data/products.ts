import type { Product } from "@/types/catalog";

// Carta estándar oficial de 21 colores de Premecol Plaster (catálogo + sistema tintométrico PlasterCOLOR de +1.000 colores)
const PREMECOL_COLORES_ESTANDAR: string[] = [
  "Ocre",
  "Sepia",
  "Beige",
  "Crema",
  "Arena",
  "Ámbar",
  "Ártico",
  "Marfil",
  "Aluminio",
  "Ceniza",
  "Champagne",
  "Adobe",
  "Plomo",
  "Grafito",
  "Negro",
  "Azabache",
  "Mercurio",
  "Siena",
  "Visón",
  "Verde Cemento",
  "Bermellón",
];

// Catálogo base de productos de NEA Revestimientos S.R.L.
// Para agregar nuevos materiales, simplemente añadí un objeto respetando el tipo `Product`.
// Las imágenes soportan tanto archivos WebP locales (/images/...) como URLs externas
// (Cloudinary, Cloudflare R2, Supabase Storage o Unsplash).

export const products: Product[] = [
  // =========================================================================
  // CERÁMICOS
  // =========================================================================
  {
    id: "prod-cer-001",
    codigo: "CER-TRA-014",
    nombre: "Travertino Raw",
    slug: "travertino-raw",
    categoria: "ceramicos",
    subcategoria: "Símil Piedra Natural",
    marca: "Vite",
    descripcionCorta:
      "Placa rectificada símil piedra travertino en acabado mate poroso de estética orgánica y sobria.",
    descripcion:
      "Travertino Raw reproduce con fidelidad las vetas horizontales y la porosidad serena de la piedra travertino natural, combinadas con las prestaciones técnicas del porcelanato rectificado. Ideal para muros protagonistas en livings, baños de autor, halls y fachadas protegidas con mínima junta.",
    imagenes: [
      "/images/productos/travertino-raw-obra.webp",
      "https://images.unsplash.com/photo-1789659529658-4ceaf4777f72?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "60 x 120 cm (rectificado)",
      acabado: "Mate natural poroso",
      uso: ["Interior", "Exterior", "Pared"],
      rendimiento: "1,44 m² por caja (2 placas)",
      presentacion: "Caja x 2 unidades — Espesor 9,5 mm",
      coloresDisponibles: ["Arena Raw", "Marfil Romano", "Gris Piedra"],
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-cer-002",
    codigo: "CER-MAR-022",
    nombre: "Calacatta Statuario Satinado",
    slug: "calacatta-statuario-satinado",
    categoria: "ceramicos",
    subcategoria: "Símil Mármol",
    marca: "Cerro Negro",
    descripcionCorta:
      "Revestimiento rectificado de gran formato con vetas grises sutiles sobre base blanca luminosa.",
    descripcion:
      "Inspirado en el mármol italiano Statuario, ofrece una superficie satinada sedosa que suaviza los reflejos y multiplica la luminosidad interior. Su borde rectificado permite juntas mínimas de 2 mm para lograr paños continuos en baños, cocinas y recepciones.",
    imagenes: [
      "https://images.unsplash.com/photo-1782805134559-825155d2ba98?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1741472288683-af40b1f6a6db?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "60 x 120 cm (rectificado)",
      acabado: "Satinado sedoso",
      uso: ["Interior", "Pared", "Piso"],
      rendimiento: "1,44 m² por caja (2 placas)",
      presentacion: "Caja x 2 unidades — Primera calidad",
      coloresDisponibles: ["Blanco Vetado Gris", "Blanco Vetado Oro"],
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-cer-003",
    codigo: "CER-REL-031",
    nombre: "Cerámico Craft Relieve Blanco",
    slug: "ceramico-craft-relieve-blanco",
    categoria: "ceramicos",
    subcategoria: "Relieve Decorativo",
    marca: "San Lorenzo",
    descripcionCorta:
      "Cerámico arquitectónico en relieve geométrico suave ideal para muros focales, cocinas y baños.",
    descripcion:
      "Piezas cerámicas de geometría escultórica que generan sutiles juegos de luz y sombra sobre muros de cocinas, barras, toilettes y locales comerciales. Su terminación esmaltada limpia realza la amplitud visual y facilita la higiene diaria.",
    imagenes: [
      "https://images.unsplash.com/photo-1765556556784-7656ee0a1bd8?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1556912173-3bb406ef7e77?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "15 x 15 cm",
      acabado: "Relieve geométrico satinado",
      uso: ["Interior", "Pared"],
      rendimiento: "1,00 m² por caja (44 piezas)",
      presentacion: "Caja x 44 unidades",
      coloresDisponibles: [
        "Blanco Tiza",
        "Arena Suave",
        "Verde Salvia",
        "Grafito",
      ],
    },
    destacado: false,
    nuevo: true,
  },

  // =========================================================================
  // PISOS
  // =========================================================================
  {
    id: "prod-pis-001",
    codigo: "PIS-POR-104",
    nombre: "Porcelanato Hormigón Urbano 80x80",
    slug: "porcelanato-hormigon-urbano",
    categoria: "pisos",
    subcategoria: "Porcelanato Cementicio",
    marca: "Vite",
    descripcionCorta:
      "Porcelanato técnico de gran formato efecto cemento alisado con alta resistencia al tránsito.",
    descripcion:
      "Desarrollado para proyectos contemporáneos de estética minimalista e industrial limpia. Su gráfica cementicia de baja variación tonal crea pisos continuos de gran amplitud visual, con nula absorción de agua y excelente comportamiento frente al desgaste diario.",
    imagenes: [
      "/images/productos/porcelanato-hormigon-urbano-obra.webp",
      "/images/productos/porcelanato-hormigon-urbano-detalle.webp",
    ],
    especificaciones: {
      medidas: "80 x 80 cm (rectificado)",
      acabado: "Mate arquitectónico",
      uso: ["Interior", "Exterior", "Piso", "Pared"],
      rendimiento: "1,92 m² por caja (3 placas)",
      presentacion: "Caja x 3 unidades — Alto tránsito PEI 5",
      coloresDisponibles: ["Cemento Claro", "Gris Hormigón", "Antracita"],
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pis-002",
    codigo: "PIS-SPC-209",
    nombre: "Piso Vinílico SPC Roble Nórdico",
    slug: "piso-vinilico-spc-roble-nordico",
    categoria: "pisos",
    subcategoria: "Vinílico Rígido SPC",
    marca: "Solum",
    descripcionCorta:
      "Piso rígido con núcleo mineral 100% resistente al agua, manta acústica integrada y encastre click.",
    descripcion:
      "Combina la calidez visual del roble natural con la estabilidad dimensional del núcleo Stone Plastic Composite (SPC). Se instala en seco directamente sobre pisos existentes nivelados sin generar polvo ni obra húmeda, resultando apto para livings, dormitorios, oficinas y cocinas.",
    imagenes: [
      "/images/productos/piso-spc-roble-obra.webp",
      "/images/productos/piso-spc-roble-detalle.webp",
    ],
    especificaciones: {
      medidas: "18,2 x 122 cm — Espesor 5,5 mm (incluye manta IXPE)",
      acabado: "Textura madera sincronizada mate",
      uso: ["Interior", "Piso"],
      rendimiento: "2,22 m² por caja (10 tablas)",
      presentacion: "Caja x 10 tablas — Sistema Click 100% impermeable",
      coloresDisponibles: [
        "Roble Nórdico",
        "Roble Miel",
        "Nogal Ahumado",
        "Fresno Gris",
      ],
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-pis-003",
    codigo: "PIS-MAD-312",
    nombre: "Porcelanato Deck Lapacho Antideslizante",
    slug: "porcelanato-deck-lapacho",
    categoria: "pisos",
    subcategoria: "Símil Madera Exterior",
    marca: "Alberdi",
    descripcionCorta:
      "Tablas porcelánicas símil madera dura con agarre R11 para galerías, quinchos y terrazas.",
    descripcion:
      "Toda la nobleza cromática del lapacho sin el mantenimiento anual de las maderas naturales expuestas al sol y la lluvia. Su relieve micro-antideslizante brinda seguridad en pisos exteriores, bordes de piscinas y semicubiertos de alto uso.",
    imagenes: [
      "https://images.unsplash.com/photo-1617850687395-620757feb1f3?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1605202295059-b952ed202b33?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "20 x 120 cm (rectificado)",
      acabado: "Antideslizante R11",
      uso: ["Exterior", "Interior", "Piso"],
      rendimiento: "1,44 m² por caja (6 tablas)",
      presentacion: "Caja x 6 tablas — Apto intemperie",
      coloresDisponibles: ["Lapacho Natural", "Castaño Tostado", "Roble Gris"],
    },
    destacado: false,
    nuevo: false,
  },

  // =========================================================================
  // WALL PANELS
  // =========================================================================
  {
    id: "prod-wp-001",
    codigo: "WP-ACU-001",
    nombre: "Wood Acústico Roble Natural",
    slug: "wood-acustico-roble-natural",
    categoria: "wall-panels",
    subcategoria: "Wood Acústico",
    marca: "Solum",
    descripcionCorta:
      "Panel arquitectónico de listones enchapados en roble sobre base fonoabsorbente de fieltro negro.",
    descripcion:
      "Nuestro panel estrella para transformar muros y cielorrasos en una sola jornada. Los listones de madera natural aportan ritmo lineal y calidez, mientras la base de fieltro PET reciclado de 9 mm reduce la reverberación sonora en livings, salas de reuniones, estudios y dormitorios.",
    imagenes: [
      "/images/productos/wood-acustico-roble-obra.webp",
      "/images/productos/wood-acustico-roble-detalle.webp",
    ],
    especificaciones: {
      medidas: "60 x 240 cm — Espesor total 21 mm",
      acabado: "Enchapado roble natural mate sobre fieltro carbón",
      uso: ["Interior", "Pared"],
      rendimiento: "1,44 m² por placa",
      presentacion: "Placa rígida fonoabsorbente (NRC 0,80)",
      coloresDisponibles: [
        "Roble Natural",
        "Nogal Oscuro",
        "Roble Ahumado",
        "Fresno Claro",
      ],
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-wp-002",
    codigo: "WP-WPC-012",
    nombre: "Wall Panel WPC Listonado Nogal",
    slug: "wall-panel-wpc-listonado-nogal",
    categoria: "wall-panels",
    subcategoria: "Panel Listonado WPC",
    marca: "Muresco",
    descripcionCorta:
      "Revestimiento acanalado en compuesto madera-polímero de encastre oculto y cero mantenimiento.",
    descripcion:
      "Perfiles WPC de 2,90 metros de altura que cubren de piso a techo sin cortes intermedios. Resistentes a la humedad ambiente, golpes leves y fáciles de limpiar, ideales para respaldos de cama, módulos de TV, recibidores y locales gastronómicos o comerciales.",
    imagenes: [
      "/images/productos/wall-panel-wpc-nogal-obra.webp",
      "/images/productos/wall-panel-wpc-nogal-detalle.webp",
    ],
    especificaciones: {
      medidas: "16 x 290 cm — Espesor 24 mm",
      acabado: "Símil madera mate libre de mantenimiento",
      uso: ["Interior", "Pared"],
      rendimiento: "0,464 m² por tira (encastre macho-hembra)",
      presentacion: "Tira individual de 2,90 m",
      coloresDisponibles: [
        "Nogal Tabaco",
        "Teka Dorado",
        "Gris Grafito",
        "Blanco Mate",
      ],
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-wp-003",
    codigo: "WP-FLU-019",
    nombre: "Panel Fluted Piedra Acanalado",
    slug: "panel-fluted-piedra-acanalado",
    categoria: "wall-panels",
    subcategoria: "Revestimiento Decorativo",
    marca: "Solum",
    descripcionCorta:
      "Perfil lineal estriado en polímero de alta densidad, liviano, resistente al agua y pintable.",
    descripcion:
      "Diseñado para crear muros escultóricos con finas líneas de luz y sombra. Su terminación mineral mate se puede dejar en su tono piedra original o pintar con látex al agua para integrarlo por completo a la paleta arquitectónica del ambiente.",
    imagenes: [
      "/images/productos/panel-fluted-piedra-obra.webp",
      "/images/productos/panel-fluted-piedra-detalle.webp",
    ],
    especificaciones: {
      medidas: "12 x 290 cm — Espesor 12 mm",
      acabado: "Mate mineral pintable",
      uso: ["Interior", "Pared"],
      rendimiento: "0,348 m² por perfil",
      presentacion: "Perfil rígido de alta densidad — Colocación con adhesivo",
      coloresDisponibles: [
        "Blanco Mate",
        "Arena Mineral",
        "Gris Cemento",
        "Negro Carbón",
      ],
    },
    destacado: false,
    nuevo: true,
  },

  // =========================================================================
  // PLASTERS — CATÁLOGO OFICIAL PREMECOL® PLASTER
  // =========================================================================
  {
    id: "prod-pla-dur-liso",
    codigo: "PLA-DUR-001",
    nombre: "Plaster Dur Color Liso",
    slug: "plaster-dur-color-liso",
    categoria: "plasters",
    subcategoria: "Dur Color",
    marca: "Premecol",
    descripcionCorta:
      "Nueva línea de revestimiento acrílico textura lisa con tonos más puros, exclusiva luminosidad y extra protección hidrofugante.",
    descripcion:
      "Revestimiento acrílico de exclusiva textura lisa para la protección y terminación de fachadas y muros interiores o exteriores, logrando una apariencia sobria y natural de alto valor estético a partir de tonos luminosos. Aplicación con llana metálica y terminación con llana plástica. Disponible en los 21 colores estándar y más de 1.000 tonos del sistema tintométrico PlasterCOLOR.",
    imagenes: [
      "/images/plasters/dur-color-liso-textura.webp",
      "/images/plasters/dur-color-obra.webp",
      "/images/plasters/dur-color-liso-muestra-claro.webp",
      "/images/plasters/dur-color-liso-muestra-oscuro.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Liso luminoso con extra protección hidrofugante",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-pla-dur-labrado",
    codigo: "PLA-DUR-002",
    nombre: "Plaster Dur Color Labrado",
    slug: "plaster-dur-color-labrado",
    categoria: "plasters",
    subcategoria: "Dur Color",
    marca: "Premecol",
    descripcionCorta:
      "Nueva línea de revestimiento acrílico textura labrada (rulato o travertino) con tonos luminosos y extra protección hidrofugante.",
    descripcion:
      "Revestimiento acrílico de exclusiva textura labrada para la protección y terminación de fachadas y muros interiores o exteriores. Ofrece extra protección hidrofugante y permite terminación rulato o travertino con llana plástica tras la aplicación a llana metálica. Disponible en los 21 colores estándar y más de 1.000 tonos PlasterCOLOR.",
    imagenes: [
      "/images/plasters/dur-color-labrado-textura.webp",
      "/images/plasters/dur-color-obra.webp",
      "/images/plasters/dur-color-labrado-muestra-claro.webp",
      "/images/plasters/dur-color-labrado-muestra-arena.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Labrado (rulato o travertino) hidrofugante",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-pla-nat-ba",
    codigo: "PLA-NAT-001",
    nombre: "Plaster Dur Natural — Buenos Aires",
    slug: "plaster-dur-natural-buenos-aires",
    categoria: "plasters",
    subcategoria: "Dur Natural",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico símil piedra en tono natural Buenos Aires (gris pétreo) de máxima resistencia climática.",
    descripcion:
      "Revestimiento acrílico símil piedra para la protección y terminación de fachadas, muros y cielorrasos interiores y exteriores. El tono Buenos Aires reproduce una apariencia pétrea gris natural determinada por minerales seleccionados, otorgando máxima resistencia a los agentes climáticos y al desgaste.",
    imagenes: [
      "/images/plasters/dur-natural-buenos-aires.webp",
      "/images/plasters/dur-natural-obra.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Símil piedra natural (terminación rulato)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica (rulato)",
      presentacion: "Balde Premecol Plaster — Línea Dur Natural (4 tonos minerales)",
      coloresDisponibles: ["Buenos Aires", "Londres", "Madrid", "París"],
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pla-nat-lon",
    codigo: "PLA-NAT-002",
    nombre: "Plaster Dur Natural — Londres",
    slug: "plaster-dur-natural-londres",
    categoria: "plasters",
    subcategoria: "Dur Natural",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico símil piedra en tono natural Londres (blanco mineral luminoso) para fachadas y muros.",
    descripcion:
      "Revestimiento acrílico símil piedra para la protección y terminación de fachadas, muros y cielorrasos interiores y exteriores. El tono Londres ofrece una luminosidad pétrea blanca mineral con máxima resistencia a la intemperie y al desgaste.",
    imagenes: [
      "/images/plasters/dur-natural-londres.webp",
      "/images/plasters/dur-natural-obra.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Símil piedra natural (terminación rulato)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica (rulato)",
      presentacion: "Balde Premecol Plaster — Línea Dur Natural (4 tonos minerales)",
      coloresDisponibles: ["Londres", "Buenos Aires", "Madrid", "París"],
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-nat-mad",
    codigo: "PLA-NAT-003",
    nombre: "Plaster Dur Natural — Madrid",
    slug: "plaster-dur-natural-madrid",
    categoria: "plasters",
    subcategoria: "Dur Natural",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico símil piedra en tono natural Madrid (gris claro piedra) para muros y cielorrasos.",
    descripcion:
      "Revestimiento acrílico símil piedra para la protección y terminación de fachadas, muros y cielorrasos interiores y exteriores. El tono Madrid aporta una tonalidad pétrea clara equilibrada y sobria con alta durabilidad frente al clima.",
    imagenes: [
      "/images/plasters/dur-natural-madrid.webp",
      "/images/plasters/dur-natural-obra.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Símil piedra natural (terminación rulato)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica (rulato)",
      presentacion: "Balde Premecol Plaster — Línea Dur Natural (4 tonos minerales)",
      coloresDisponibles: ["Madrid", "Buenos Aires", "Londres", "París"],
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-nat-par",
    codigo: "PLA-NAT-004",
    nombre: "Plaster Dur Natural — París",
    slug: "plaster-dur-natural-paris",
    categoria: "plasters",
    subcategoria: "Dur Natural",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico símil piedra en tono natural París (arena cálida mineral) de gran resistencia exterior.",
    descripcion:
      "Revestimiento acrílico símil piedra para la protección y terminación de fachadas, muros y cielorrasos interiores y exteriores. El tono París remite a la piedra natural arenisca cálida, otorgando elegancia arquitectónica y máxima resistencia climática.",
    imagenes: [
      "/images/plasters/dur-natural-paris.webp",
      "/images/plasters/dur-natural-obra.webp",
    ],
    especificaciones: {
      medidas: "Capa fina continua (1 a 3 mm)",
      acabado: "Símil piedra natural (terminación rulato)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica (rulato)",
      presentacion: "Balde Premecol Plaster — Línea Dur Natural (4 tonos minerales)",
      coloresDisponibles: ["París", "Buenos Aires", "Londres", "Madrid"],
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pla-for-fino",
    codigo: "PLA-FOR-001",
    nombre: "Plaster Forma Fino",
    slug: "plaster-forma-fino",
    categoria: "plasters",
    subcategoria: "Forma",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico texturable de grano fino para fachadas, muros y cielorrasos con terminación rulato o travertino.",
    descripcion:
      "Revestimiento acrílico texturable de árido fino que corrige imperfecciones superficiales con un dibujo delicado y prolijo en fachadas, muros y cielorrasos interiores y exteriores. Se aplica con llana metálica y admite terminación rulato o travertino con llana plástica.",
    imagenes: [
      "/images/plasters/forma-fino-textura.webp",
      "/images/plasters/forma-obra-interior.webp",
      "/images/plasters/forma-fino-muestra-marfil.webp",
      "/images/plasters/forma-fino-muestra-terracota.webp",
    ],
    especificaciones: {
      medidas: "Granulometría Fino (espesor 1 a 3 mm)",
      acabado: "Texturado fino (rulato o travertino)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pla-for-entrefino",
    codigo: "PLA-FOR-002",
    nombre: "Plaster Forma Entrefino",
    slug: "plaster-forma-entrefino",
    categoria: "plasters",
    subcategoria: "Forma",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico texturable de grano entrefino, equilibrio ideal entre suavidad visual y textura definida.",
    descripcion:
      "Revestimiento acrílico texturable con tamaño de árido entrefino pensado para protección y terminación de fachadas, muros y cielorrasos interiores o exteriores. Ofrece una textura rulato o travertino equilibrada que disimula imperfecciones del revoque base.",
    imagenes: [
      "/images/plasters/forma-entrefino-textura.webp",
      "/images/plasters/forma-obra-fachada.webp",
    ],
    especificaciones: {
      medidas: "Granulometría Entrefino (espesor 1 a 3 mm)",
      acabado: "Texturado entrefino (rulato o travertino)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-for-medio",
    codigo: "PLA-FOR-003",
    nombre: "Plaster Forma Medio",
    slug: "plaster-forma-medio",
    categoria: "plasters",
    subcategoria: "Forma",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico texturable de grano medio con dibujo marcado para fachadas y muros de alto carácter.",
    descripcion:
      "Revestimiento acrílico texturable de granulometría media para fachadas, muros y cielorrasos interiores o exteriores. Permite lograr surcos rulato o travertino bien definidos con excelente elasticidad y protección impermeable.",
    imagenes: [
      "/images/plasters/forma-medio-textura.webp",
      "/images/plasters/forma-obra-fachada.webp",
    ],
    especificaciones: {
      medidas: "Granulometría Medio (espesor 1 a 3 mm)",
      acabado: "Texturado medio (rulato o travertino)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-for-grueso",
    codigo: "PLA-FOR-004",
    nombre: "Plaster Forma Grueso",
    slug: "plaster-forma-grueso",
    categoria: "plasters",
    subcategoria: "Forma",
    marca: "Premecol",
    descripcionCorta:
      "Revestimiento acrílico texturable de árido grueso para relieve arquitectónico profundo y máxima cobertura de imperfecciones.",
    descripcion:
      "La textura de mayor granulometría dentro de la línea Plaster Forma. Ideal para frentes, muros exteriores e interiores que buscan un relieve arquitectónico rústico y profundo en terminación rulato o travertino.",
    imagenes: [
      "/images/plasters/forma-grueso-textura.webp",
      "/images/plasters/forma-obra-interior.webp",
    ],
    especificaciones: {
      medidas: "Granulometría Grueso (espesor hasta 3 mm)",
      acabado: "Texturado grueso (rulato o travertino)",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con llana metálica · Terminación llana plástica",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-rp-ultrafino",
    codigo: "PLA-RP-001",
    nombre: "Plaster RP Fibrado Ultrafino",
    slug: "plaster-rp-fibrado-ultrafino",
    categoria: "plasters",
    subcategoria: "RP Rodillable",
    marca: "Premecol",
    descripcionCorta:
      "Revoque plástico acrílico rodillable fibrado ultrafino para renovación y terminación suave de muros interiores y exteriores.",
    descripcion:
      "Revestimiento acrílico rodillable de textura sumamente suave y delicada, reforzado con fibras para mejorar la resistencia a microfisuras. Apto para aplicación rápida con rodillo o terminación a soplete en fachadas, baños, interiores y renovaciones.",
    imagenes: [
      "/images/plasters/rp-fibrado-ultrafino-textura.webp",
      "/images/plasters/rp-obra-bano.webp",
    ],
    especificaciones: {
      medidas: "Revoque plástico rodillable ultrafino",
      acabado: "Suave rodillable / sopleteable fibrado ultrafino",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con rodillo · Terminación rodillo o soplete",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-rp-fibrado",
    codigo: "PLA-RP-002",
    nombre: "Plaster RP Fibrado",
    slug: "plaster-rp-fibrado",
    categoria: "plasters",
    subcategoria: "RP Rodillable",
    marca: "Premecol",
    descripcionCorta:
      "Revoque plástico rodillable fibrado de textura pareja y alta flexibilidad para fachadas, terrazas e interiores.",
    descripcion:
      "Revestimiento acrílico rodillable con incorporación de fibras que brinda mayor elasticidad y protección impermeable sobre fachadas, patios y muros interiores. Se aplica de forma ágil con rodillo o soplete, logrando una terminación continua y uniforme.",
    imagenes: [
      "/images/plasters/rp-fibrado-textura.webp",
      "/images/plasters/rp-obra-terraza.webp",
      "/images/plasters/rp-fibrado-muestra-celeste.webp",
    ],
    especificaciones: {
      medidas: "Revoque plástico rodillable fibrado",
      acabado: "Textura suave rodillable / sopleteable fibrado",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con rodillo · Terminación rodillo o soplete",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pla-rp-clasico",
    codigo: "PLA-RP-003",
    nombre: "Plaster RP Clásico",
    slug: "plaster-rp-clasico",
    categoria: "plasters",
    subcategoria: "RP Rodillable",
    marca: "Premecol",
    descripcionCorta:
      "Revoque plástico rodillable clásico con relieve tipo cáscara suave para protección y renovación de paredes.",
    descripcion:
      "Revestimiento acrílico rodillable de textura clásica ligeramente más pronunciada según la herramienta utilizada (rodillo o soplete). Ideal para proteger, terminar o renovar fachadas y muros interiores con rápida ejecución.",
    imagenes: [
      "/images/plasters/rp-clasico-textura.webp",
      "/images/plasters/rp-obra-bano.webp",
    ],
    especificaciones: {
      medidas: "Revoque plástico rodillable clásico",
      acabado: "Textura clásica rodillable / sopleteable",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con rodillo · Terminación rodillo o soplete",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-paint",
    codigo: "PLA-PAI-001",
    nombre: "Plaster Paint Renovación",
    slug: "plaster-paint-renovacion",
    categoria: "plasters",
    subcategoria: "Paint",
    marca: "Premecol",
    descripcionCorta:
      "Pintura altamente transpirable para proteger, decorar o renovar muros y cielorrasos con terminación suave de alta resistencia.",
    descripcion:
      "Recubrimiento acrílico altamente transpirable especialmente formulado para renovar revestimientos plásticos existentes o pintar muros y cielorrasos interiores y exteriores. Permite aplicación a pincel, rodillo o soplete con excelente poder cubritivo.",
    imagenes: [
      "/images/plasters/paint-renovacion-textura.webp",
      "/images/plasters/paint-obra-fachada.webp",
      "/images/plasters/paint-aplicacion-rodillo.webp",
      "/images/plasters/paint-renovacion-blanco.webp",
    ],
    especificaciones: {
      medidas: "Recubrimiento transpirable de renovación",
      acabado: "Suave mate transpirable de alta resistencia",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación y terminación con pincel, rodillo o soplete",
      presentacion: "Balde Premecol Plaster — 21 colores estándar + PlasterCOLOR (+1.000 colores)",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
  {
    id: "prod-pla-fondo",
    codigo: "PLA-FON-001",
    nombre: "Plaster Fondo Color",
    slug: "plaster-fondo-color",
    categoria: "plasters",
    subcategoria: "Fondo Color",
    marca: "Premecol",
    descripcionCorta:
      "Base acrílica imprimante con color para homogeneizar absorción y tono del soporte antes del revestimiento.",
    descripcion:
      "Base acrílica diseñada para aplicar como fondo previo a los revestimientos Premecol Plaster. Homogeneiza la absorción de agua y el color de los soportes, mejora la impermeabilidad del sistema y disminuye el consumo final de revestimiento.",
    imagenes: [
      "/images/plasters/fondo-color-aplicacion.webp",
      "/images/plasters/fondo-color-cobertura.webp",
    ],
    especificaciones: {
      medidas: "Base imprimante previa al revestimiento",
      acabado: "Base acrílica mate pigmentada",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "Aplicación con pincel o rodillo",
      presentacion: "Balde Premecol Plaster — Disponible al tono del revestimiento",
      coloresDisponibles: PREMECOL_COLORES_ESTANDAR,
    },
    destacado: false,
    nuevo: false,
  },
];
