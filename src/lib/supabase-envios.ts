import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Cliente server-side de Supabase para el módulo privado de envíos (/envios).
// Utiliza la Service Role Key exclusivamente desde Route Handlers y Server Components.

export const ENVIOS_FIRMAS_BUCKET = "envios-firmas";

let cachedClient: SupabaseClient | null = null;

export function getSupabaseEnviosClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Faltan variables de entorno de Supabase (SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY)."
    );
  }

  cachedClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

// Genera una URL firmada temporal para visualizar una firma PNG privada desde Supabase Storage
export async function crearUrlFirmadaFirma(
  firmaPath: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const supabase = getSupabaseEnviosClient();
  const { data, error } = await supabase.storage
    .from(ENVIOS_FIRMAS_BUCKET)
    .createSignedUrl(firmaPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}
