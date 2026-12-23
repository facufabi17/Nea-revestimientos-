-- =============================================================================
-- Schema de Supabase para el módulo privado de repartos (/envios)
-- NEA Revestimientos S.R.L.
--
-- Instrucciones:
-- 1. Abrí tu proyecto en Supabase -> SQL Editor -> New query.
-- 2. Pegá este archivo completo y ejecutá (Run).
-- 3. Creará la tabla `public.envios`, índices, trigger de `updated_at`,
--    RLS bloqueado para acceso público y el bucket privado `envios-firmas`.
-- =============================================================================

-- Extensión estándar para generación de UUIDs (generalmente ya activa en Supabase)
create extension if not exists pgcrypto;

-- Tabla principal de envíos sincronizados desde Tango Factura
create table if not exists public.envios (
  id uuid primary key default gen_random_uuid(),
  movimiento_id bigint unique not null,
  comprobante text not null,
  fecha_emision date not null,
  cliente_nombre text not null,
  contacto_nombre text,
  direccion text not null,
  localidad text,
  telefono text,
  horario_notas text,
  descripcion_cruda text,
  costo_envio numeric(12,2),
  estado_pago text check (estado_pago in ('pagado', 'paga_en_domicilio', 'sin_cargo')),
  pago_notas text,
  items jsonb not null default '[]'::jsonb,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'entregado')),
  entregado_at timestamptz,
  recibido_por_nombre text,
  recibido_por_dni text,
  repartidor_nombre text,
  notas_entrega text,
  firma_path text,
  ubicacion_gps jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices para acelerar filtros por estado, fecha y orden de entregas
create index if not exists idx_envios_estado_fecha
  on public.envios (estado, fecha_emision desc, created_at desc);

create index if not exists idx_envios_entregado_at
  on public.envios (entregado_at desc);

-- Función y trigger para mantener updated_at actualizado automáticamente
create or replace function public.set_envios_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_envios_updated_at on public.envios;
create trigger trg_envios_updated_at
  before update on public.envios
  for each row
  execute function public.set_envios_updated_at();

-- Seguridad: habilitar RLS sin políticas públicas y otorgar permisos explícitos al rol service_role.
-- Solo el backend de Next.js (con SUPABASE_SERVICE_ROLE_KEY) puede leer y escribir.
alter table public.envios enable row level security;

revoke all on table public.envios from anon, authenticated;
grant usage on schema public to service_role;
grant all on table public.envios to service_role;

-- Bucket privado de Supabase Storage exclusivo para las firmas PNG de conformidad
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'envios-firmas',
  'envios-firmas',
  false,
  2097152, -- 2 MB máximo por firma PNG
  array['image/png']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
