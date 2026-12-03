import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Configuración de ESLint 9 (flat config) para Next.js 16 y TypeScript estricto
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Carpetas generadas excluidas del análisis estático
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
