// Configuración centralizada de NEA Revestimientos S.R.L.
// Modificá estos datos en un solo lugar para actualizar enlaces, contacto y SEO en todo el sitio.

export const siteConfig = {
  nombre: "NEA Revestimientos S.R.L.",
  nombreCorto: "NEA Revestimientos",
  lema: "Construcción - Arquitectura | Expertos en materiales de construcción",
  subtituloHero: "Asesoramiento personalizado para tus proyectos",
  descripcionSeo:
    "Catálogo digital de NEA Revestimientos S.R.L. Cerámicos, porcelanatos, pisos vinílicos SPC, wall panels acústicos y plasters con asesoramiento técnico para obras y estudios de arquitectura.",
  // URL base del sitio en producción (editable por variable de entorno en Vercel)
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://nearevestimientos.vercel.app",
  contacto: {
    // Número internacional sin signos ni espacios para wa.me (ej: 5493624000000)
    whatsappNumero: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "5493624000000",
    whatsappDisplay: "+54 9 362 400-0000",
    telefono: "(0362) 400-0000",
    email: "ventas@nearevestimientos.com.ar",
    mensajeGeneralWhatsapp:
      "Hola NEA Revestimientos, quiero solicitar asesoramiento sobre materiales del catálogo digital.",
    mensajeVendedorWhatsapp:
      "Hola NEA Revestimientos, quiero chatear con un vendedor para consultar precios y stock.",
    mensajeAsesoramientoWhatsapp:
      "Hola NEA Revestimientos, necesito asesoramiento profesional para mi proyecto u obra.",
    // URL del formulario de Google para recopilar opiniones de clientes (reemplazar por el enlace definitivo)
    encuestaOpinionUrl:
      process.env.NEXT_PUBLIC_OPINION_FORM_URL ||
      "https://docs.google.com/forms/",
  },
  ubicacion: {
    direccion: "Av. 9 de Julio 3447, Resistencia",
    provinciaPais: "Chaco, Argentina",
    referencia: "Showroom y atención a estudios de arquitectura y obras",
    googleMapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Av.+9+de+Julio+3447,+Resistencia,+Chaco",
  },
  horarios: [
    { dias: "Lunes a Viernes", horario: "08:00 a 12:30 hs · 16:00 a 20:00 hs" },
    { dias: "Sábados", horario: "08:30 a 13:00 hs" },
  ],
  redes: {
    instagramHandle: "@nearevestimientos",
    instagramUrl: "https://www.instagram.com/nearevestimientos/",
    linktreeUrl: "https://linktr.ee/nearevestimientos",
  },
} as const;

// Construye un enlace directo a WhatsApp con un mensaje codificado
export function buildWhatsAppUrl(mensaje: string): string {
  const numeroLimpio = siteConfig.contacto.whatsappNumero.replace(/\D/g, "");
  return `https://wa.me/${numeroLimpio}?text=${encodeURIComponent(mensaje)}`;
}

// Genera el mensaje prearmado para consultar por un producto específico (con variante opcional)
export function buildProductWhatsAppUrl(params: {
  nombre: string;
  codigo: string;
  colorSeleccionado?: string;
}): string {
  const sufijoColor = params.colorSeleccionado
    ? ` en color/variante ${params.colorSeleccionado}`
    : "";
  const mensaje = `Hola NEA Revestimientos, quiero consultar por el producto ${params.nombre}${sufijoColor} (Cód: ${params.codigo})`;
  return buildWhatsAppUrl(mensaje);
}
