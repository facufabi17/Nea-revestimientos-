// Tipos estrictos del módulo privado de gestión de entregas (/envios)

export type EnvioEstado = "pendiente" | "entregado";
export type EnvioEstadoPago = "pagado" | "paga_en_domicilio" | "sin_cargo";

// Renglón de mercadería a entregar dentro de un envío
export interface EnvioItem {
  codigo?: string | null;
  nombre: string;
  cantidad: number;
  unidad?: string | null;
}

// Coordenadas GPS opcionales capturadas al momento de registrar la entrega
export interface EnvioUbicacionGps {
  lat: number;
  lng: number;
  accuracy?: number | null;
}

// Registro almacenado en la tabla `public.envios` de Supabase
export interface EnvioRecord {
  id: string;
  movimiento_id: number;
  comprobante: string;
  fecha_emision: string;
  cliente_nombre: string;
  contacto_nombre: string | null;
  direccion: string;
  localidad: string | null;
  telefono: string | null;
  horario_notas: string | null;
  descripcion_cruda: string | null;
  costo_envio: number | null;
  estado_pago: EnvioEstadoPago | null;
  pago_notas: string | null;
  items: EnvioItem[];
  estado: EnvioEstado;
  entregado_at: string | null;
  recibido_por_nombre: string | null;
  recibido_por_dni: string | null;
  repartidor_nombre: string | null;
  notas_entrega: string | null;
  firma_path: string | null;
  ubicacion_gps: EnvioUbicacionGps | null;
  created_at: string;
  updated_at: string;
}

// Enriquecimiento devuelto por la API cuando existe firma en Storage
export interface EnvioConFirma extends EnvioRecord {
  firma_url?: string | null;
}

// Respuesta de listado de envíos
export interface EnviosListResponse {
  envios: EnvioConFirma[];
  contadores: {
    pendientes: number;
    entregados: number;
  };
}
