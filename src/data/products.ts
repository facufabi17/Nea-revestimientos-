import type { Product } from "@/types/catalog";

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
  // PLASTERS
  // =========================================================================
  {
    id: "prod-pla-001",
    codigo: "PLA-TEX-008",
    nombre: "Plaster Texturado Fino Arena",
    slug: "plaster-texturado-fino-arena",
    categoria: "plasters",
    subcategoria: "Texturado Fino",
    marca: "Revear",
    descripcionCorta:
      "Revoque plástico continuo de grano fino con color incorporado: reemplaza fino y pintura.",
    descripcion:
      "Revestimiento acrílico elástico formulado con cargas minerales seleccionadas que brinda un acabado llanado uniforme y contemporáneo. Impermeable al agua de lluvia, permeable al vapor y resistente a los rayos UV, apto tanto para fachadas como para muros interiores.",
    imagenes: [
      "/images/productos/plaster-texturado-fino-obra.webp",
      "/images/productos/plaster-texturado-fino-detalle.webp",
    ],
    especificaciones: {
      medidas: "Grano fino (0,8 mm)",
      acabado: "Llanado mineral mate",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "1,6 a 2,0 kg/m² (según absorción del sustrato)",
      presentacion: "Balde x 30 kg / Tambor x 300 kg — Color incorporado",
      coloresDisponibles: [
        "Arena Patagonia",
        "Blanco Cal",
        "Gris Piedra",
        "Greige Urbano",
        "Terracota Suave",
        "Grafito",
      ],
    },
    destacado: true,
    nuevo: true,
  },
  {
    id: "prod-pla-002",
    codigo: "PLA-TRA-015",
    nombre: "Plaster Travertino Mediano Impermeable",
    slug: "plaster-travertino-mediano",
    categoria: "plasters",
    subcategoria: "Travertino Plástico",
    marca: "Tarquini",
    descripcionCorta:
      "Revestimiento plástico de grano mediano con efecto rayado travertino y alta elasticidad anti-fisuras.",
    descripcion:
      "Pensado para frentes de obra nueva y refacciones que buscan carácter arquitectónico y máxima protección climática. Disimula irregularidades del revoque grueso fratasado y permite acabados rayados verticales o rústicos con excelente retención de color.",
    imagenes: [
      "https://plus.unsplash.com/premium_photo-1681400279564-729d7fde5f99?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1788204997096-e47f1ca20e4b?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "Grano mediano (1,5 mm)",
      acabado: "Rayado travertino arquitectónico",
      uso: ["Exterior", "Interior", "Pared"],
      rendimiento: "2,2 a 2,6 kg/m²",
      presentacion: "Balde x 30 kg — Impermeable y elástico",
      coloresDisponibles: [
        "Piedra París",
        "Blanco Nieve",
        "Beige Sahara",
        "Gris Hormigón",
        "Carbón",
      ],
    },
    destacado: true,
    nuevo: false,
  },
  {
    id: "prod-pla-003",
    codigo: "PLA-CAL-024",
    nombre: "Plaster Microtextura Símil Cal",
    slug: "plaster-microtextura-simil-cal",
    categoria: "plasters",
    subcategoria: "Microtextura Interior",
    marca: "Tarquini",
    descripcionCorta:
      "Revestimiento mineral ultrafino de efecto nube aterciopelado, ideal para interiores minimalistas.",
    descripcion:
      "Aporta la profundidad orgánica de los estucos y pinturas a la cal tradicionales, pero con aplicación controlada y durabilidad moderna. Genera superficies sin brillo con sutiles matices de luz que transforman livings, galerías cubiertas y dormitorios.",
    imagenes: [
      "https://images.unsplash.com/photo-1794393400151-b81bf43f40e6?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1789660017476-3351e28cb33e?auto=format&fit=crop&w=1200&q=85",
    ],
    especificaciones: {
      medidas: "Grano ultrafino (0,3 mm)",
      acabado: "Efecto nube mineral mate aterciopelado",
      uso: ["Interior", "Pared"],
      rendimiento: "0,8 a 1,1 kg/m² (en 2 manos a llana)",
      presentacion: "Balde x 15 kg y 30 kg — Listo para usar",
      coloresDisponibles: [
        "Tiza Natural",
        "Lino Crudo",
        "Humo Claro",
        "Arcilla Rosada",
        "Oliva Mineral",
      ],
    },
    destacado: false,
    nuevo: true,
  },
];
