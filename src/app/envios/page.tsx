import { EnviosApp } from "@/components/envios/EnviosApp";
import { tieneSesionPinValida } from "@/lib/envios-auth";

// Página privada mobile-first para gestión de repartos y firma digital (/envios)

export const dynamic = "force-dynamic";

export default async function EnviosPage() {
  const autenticado = await tieneSesionPinValida();
  return <EnviosApp initialAuthenticated={autenticado} />;
}
