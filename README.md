# Catálogo Digital — NEA Revestimientos S.R.L.

Aplicación web de catálogo arquitectónico desarrollada con **Next.js (App Router)**, **TypeScript estricto**, **Tailwind CSS** y **Lucide React**, optimizada para generación estática (SSG) y despliegue inmediato en **Vercel**.

## Requisitos e inicio rápido

```bash
npm install
npm run dev
```

Abrí `http://localhost:3000` en tu navegador.

### Comandos útiles

- `npm run dev`: inicia el servidor de desarrollo local.
- `npm run typecheck`: valida tipado estricto de TypeScript.
- `npm run lint`: ejecuta ESLint sin warnings.
- `npm run build`: compila la aplicación y genera estáticamente (SSG) todas las categorías y fichas de producto.

## Cómo administrar el catálogo

### 1. Configurar WhatsApp, horarios y redes
Editá `src/config/site.ts` (o definí las variables de entorno en Vercel):
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: número en formato internacional sin signos ni espacios (ej. `5493624000000`).
- `NEXT_PUBLIC_SITE_URL`: dominio final en producción para SEO y OpenGraph.

### 2. Agregar o editar productos
Abrí `src/data/products.ts` y agregá un nuevo objeto siguiendo el modelo `Product` definido en `src/types/catalog.ts`. Las fichas `/producto/[slug]` se pre-generan automáticamente en el build.

### 3. Activar nuevas categorías (Baños, Piscinas, Premezclas)
1. Descomentá el slug en `src/types/catalog.ts`.
2. Descomentá el bloque correspondiente en `src/data/categories.ts`.
3. Agregá productos asociados a esa categoría en `src/data/products.ts`.

### 4. Imágenes locales WebP y externas
`next.config.ts` ya está configurado para:
- Imágenes locales WebP/AVIF desde `public/images/...`.
- URLs remotas de **Cloudinary**, **Cloudflare R2**, **Supabase Storage** y **Unsplash**.
