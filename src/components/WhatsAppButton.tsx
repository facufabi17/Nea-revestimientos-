import { buildWhatsAppUrl, siteConfig } from "@/config/site";

// Botón reutilizable de consulta directa a WhatsApp con estética sobria de NEA Revestimientos

export interface WhatsAppButtonProps {
  /** URL ya construida (por ejemplo desde buildProductWhatsAppUrl). Si se omite, usa el mensaje general */
  href?: string;
  /** Mensaje personalizado alternativo si no se pasa `href` */
  message?: string;
  label?: string;
  variant?: "cyan" | "charcoal" | "outline" | "light";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  className?: string;
}

// Ícono SVG limpio de WhatsApp para máxima claridad en botones de contacto
export function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

const variantClasses: Record<NonNullable<WhatsAppButtonProps["variant"]>, string> = {
  cyan: "bg-brand-cyan text-white hover:bg-brand-cyan-hover border border-transparent shadow-sm",
  charcoal:
    "bg-brand-charcoal text-white hover:bg-brand-ink border border-transparent shadow-sm",
  outline:
    "bg-white text-brand-ink hover:border-brand-cyan hover:text-brand-cyan border border-brand-border",
  light:
    "bg-white/10 text-white hover:bg-white/20 border border-white/25 backdrop-blur-sm",
};

const sizeClasses: Record<NonNullable<WhatsAppButtonProps["size"]>, string> = {
  sm: "px-3.5 py-2 text-xs gap-1.5",
  md: "px-5 py-2.5 text-sm gap-2",
  lg: "px-6 py-3.5 text-sm sm:text-base gap-2.5",
};

export function WhatsAppButton({
  href,
  message,
  label = "Consultar por WhatsApp",
  variant = "cyan",
  size = "md",
  fullWidth = false,
  className = "",
}: WhatsAppButtonProps) {
  const targetHref =
    href ??
    buildWhatsAppUrl(message ?? siteConfig.contacto.mensajeGeneralWhatsapp);

  return (
    <a
      href={targetHref}
      target="_blank"
      rel="noopener noreferrer"
      className={[
        "inline-flex items-center justify-center font-medium tracking-wide transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <WhatsAppIcon className={size === "lg" ? "h-5 w-5 shrink-0" : "h-4 w-4 shrink-0"} />
      <span>{label}</span>
    </a>
  );
}
