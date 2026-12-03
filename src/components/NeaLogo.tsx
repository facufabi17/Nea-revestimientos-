// Componente reutilizable del logotipo oficial de NEA Revestimientos S.R.L.
// Soporta variante circular completa ("circle") y variante solo texto ("minimal") para marcas de agua u overlays.

export interface NeaLogoProps {
  variant?: "circle" | "minimal";
  size?: number;
  className?: string;
  /** Color del texto en la variante minimal (por defecto blanco para overlays oscuros) */
  minimalColor?: string;
}

export function NeaLogo({
  variant = "circle",
  size = 44,
  className = "",
  minimalColor = "currentColor",
}: NeaLogoProps) {
  if (variant === "minimal") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 180 112"
        width={size}
        height={Math.round((size * 112) / 180)}
        role="img"
        aria-label="NEA Revestimientos"
        className={className}
      >
        <text
          x="90"
          y="48"
          textAnchor="middle"
          fill={minimalColor}
          fontFamily="var(--font-jost), sans-serif"
          fontSize="44"
          fontWeight="500"
          letterSpacing="6"
        >
          NEA
        </text>
        <text
          x="90"
          y="92"
          textAnchor="middle"
          fill={minimalColor}
          fontFamily="var(--font-jost), sans-serif"
          fontSize="44"
          fontWeight="500"
          letterSpacing="11"
        >
          rev
        </text>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label="NEA Revestimientos"
      className={className}
    >
      <circle cx="100" cy="100" r="98" fill="#3D3D3D" />
      <text
        x="100"
        y="94"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="var(--font-jost), sans-serif"
        fontSize="44"
        fontWeight="500"
        letterSpacing="6"
      >
        NEA
      </text>
      <text
        x="100"
        y="138"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="var(--font-jost), sans-serif"
        fontSize="44"
        fontWeight="500"
        letterSpacing="11"
      >
        rev
      </text>
    </svg>
  );
}
