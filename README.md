# Catálogo Digital + Servidor MCP Remoto — NEA Revestimientos S.R.L.

Aplicación web de catálogo arquitectónico desarrollada con **Next.js 16 (App Router)**, **TypeScript estricto**, **Tailwind CSS** y **Lucide React**, optimizada para generación estática (SSG) y despliegue inmediato en **Vercel**.

Además del showroom digital, el proyecto expone un **servidor MCP remoto de Tango Factura Online (v2.0)** en `/mcp` (transporte **Streamable HTTP stateless**, 51 herramientas oficiales, 95 documentos oficiales embebidos y autenticación **OAuth 2.1 + PKCE S256** sin base de datos) listo para conectarse directamente desde la app de **Gemini**.

---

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
- `npm run build`: compila la aplicación, genera estáticamente (SSG) las páginas del catálogo y construye los endpoints dinámicos del MCP.
- `npm run generate:tfactura-docs`: regenera `src/lib/tfactura/docs-data.json` a partir de los 95 markdowns locales de `Tango Oficial NEA MCP/salida_tangofactura_md/`.
- `npm run test:mcp`: ejecuta las pruebas automatizadas locales de los validadores de escritura, descubrimiento `.well-known`, flujo OAuth 2.1 + PKCE y llamadas MCP (`initialize` v2.0.0, `tools/list` con 51 tools y annotations, `resources/list`, `resources/read` sobre `tfactura://docs` y `tools/call`). *(Requiere haber corrido `npm run build` previamente).*

---

## Cómo administrar el catálogo digital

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

---

## Servidor MCP Remoto de Tango Factura Online (Vercel + Gemini)

El servidor expone los siguientes endpoints estándar:

- `POST /mcp` (más `GET`, `DELETE` y `OPTIONS` con CORS): transporte MCP **Streamable HTTP stateless** con las **51 tools** de Tango Factura (37 de lectura + 14 de escritura con validadores previos y confirmación obligatoria `confirmado=true`) y los recursos `tfactura://docs` y `tfactura://docs/{endpoint}`.
- `GET /.well-known/oauth-protected-resource` y `GET /.well-known/oauth-protected-resource/mcp`: descubrimiento RFC 9728.
- `GET /.well-known/oauth-authorization-server`: metadatos OAuth 2.1 RFC 8414.
- `GET / POST /api/oauth/authorize`: pantalla de aprobación protegida por contraseña de administrador (`MCP_ADMIN_PASSWORD`) + PKCE `S256`.
- `POST /api/oauth/token`: emisión y renovación de tokens JWT (`authorization_code`, `refresh_token` y `client_credentials`).

### Paso 1: Generar secretos seguros para OAuth

Ejecutá en tu terminal (Node.js o OpenSSL) para generar valores aleatorios fuertes e independientes:

**Con Node.js (Windows PowerShell, macOS o Linux):**
```powershell
node -e "console.log('MCP_OAUTH_CLIENT_ID=nea-tfactura-' + require('crypto').randomBytes(8).toString('hex'))"
node -e "console.log('MCP_OAUTH_CLIENT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('MCP_OAUTH_JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('MCP_ADMIN_PASSWORD=' + require('crypto').randomBytes(18).toString('base64url'))"
```

**Con OpenSSL (alternativa):**
```bash
openssl rand -hex 32
```

Guardá esos valores en un gestor de contraseñas. **Nunca subas credenciales reales a GitHub** (`.env*` y `Tango Oficial NEA MCP/` ya están ignorados en `.gitignore`).

### Paso 2: Cargar las variables de entorno en Vercel

En tu proyecto de Vercel, andá a **Settings -> Environment Variables** y cargá todas las variables para **Production** (y Preview si querés probar en ramas):

| Variable | Descripción |
| --- | --- |
| `TF_AUTH_URL` | `https://www.tangofactura.com/Provisioning/GetAuthToken` |
| `TF_BASE_URL` | `https://www.tangofactura.com/Services/Facturacion` |
| `TF_USERNAME` | Usuario de la cuenta de Tango Factura Online |
| `TF_PASSWORD` | Contraseña de Tango Factura Online |
| `TF_USER_SECRET` | `UserSecret` provisto por Tango Factura Online |
| `TF_USER_IDENTIFIER` | `UserIdentifier` de la empresa en Tango Factura Online |
| `TF_PUBLIC_KEY` | `ApplicationPublicKey` de Tango Factura Online |
| `MCP_OAUTH_CLIENT_ID` | ID del cliente OAuth generado en el Paso 1 (ej. `nea-tfactura-...`) |
| `MCP_OAUTH_CLIENT_SECRET` | Secreto aleatorio de 32+ bytes generado en el Paso 1 |
| `MCP_OAUTH_JWT_SECRET` | Clave secreta independiente de 32+ bytes para firmar los JWT OAuth |
| `MCP_ADMIN_PASSWORD` | Contraseña que se te pedirá en la pantalla de autorización al vincular Gemini |
| `MCP_OAUTH_ALLOWED_REDIRECT_ORIGINS` | *(Opcional)* Lista separada por comas de orígenes HTTPS permitidos. Si se omite, permite por defecto `https://gemini.google.com`, `https://vertexaisearch.cloud.google.com`, `https://*.google.com` y `https://*.googleusercontent.com`. |

Luego ejecutá un **Redeploy** en Vercel para que las variables queden activas.

### Paso 3: Conectar desde la app de Gemini ("Conéctate a un servidor de MCP")

1. En Gemini, abrí la configuración de conectores / extensiones y elegí **"Conéctate a un servidor de MCP"** (conector MCP personalizado).
2. Completá los campos exactamente así:
   - **URL del servidor de MCP:** `https://<tu-dominio-en-vercel>/mcp` *(sin barra final)*
   - **ID de cliente:** el valor exacto que cargaste en `MCP_OAUTH_CLIENT_ID`
   - **Secreto del cliente:** el valor exacto que cargaste en `MCP_OAUTH_CLIENT_SECRET`
3. Hacé clic en **Conectar / Autorizar**.
4. Gemini descubrirá automáticamente `/.well-known/oauth-protected-resource` y `/.well-known/oauth-authorization-server` y abrirá la pantalla de autorización de **NEA Revestimientos S.R.L.** en `https://<tu-dominio-en-vercel>/api/oauth/authorize`.
5. Ingresá tu **`MCP_ADMIN_PASSWORD`** y presioná **Autorizar conexión**.
6. Gemini recibirá el código OAuth, lo canjeará con PKCE `S256` en `/api/oauth/token` y dejará vinculadas las **51 herramientas** y la documentación oficial embebida de Tango Factura Online (con las reglas de seguridad y confirmación previa cargadas en las instrucciones del servidor).
