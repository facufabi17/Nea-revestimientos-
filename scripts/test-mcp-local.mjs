// Pruebas automatizadas locales para el servidor MCP remoto de Tango Factura Online.
// Valida:
// 1) normalizarYValidarCompra (4 casos unitarios + validación end-to-end por MCP)
// 2) Descubrimiento OAuth 2.1 (.well-known RFC 9728 y RFC 8414)
// 3) Rechazo 401 con WWW-Authenticate RFC 9728 en /mcp sin token
// 4) Flujo completo OAuth 2.1 (authorize + PKCE S256 + token + refresh_token + client_credentials)
// 5) Llamadas MCP Streamable HTTP: initialize, tools/list (46 tools exactas) y tools/call

import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Credenciales ficticias exclusivas para este test local (nunca valores de producción)
const TEST_PORT = Number(process.env.MCP_TEST_PORT || 3199);
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const TEST_CLIENT_ID = "test-nea-mcp-client";
const TEST_CLIENT_SECRET = "test-nea-mcp-secret-solo-pruebas-locales-32bytes";
const TEST_JWT_SECRET = "test-nea-jwt-secret-solo-pruebas-locales-32bytes";
const TEST_ADMIN_PASSWORD = "test-admin-password-local";
const TEST_REDIRECT_URI = "https://gemini.google.com/oauth/callback";

const EXPECTED_TOOLS = [
  // 32 de solo lectura
  "tfactura_listar_productos",
  "tfactura_listar_conceptos",
  "tfactura_listar_clientes",
  "tfactura_listar_proveedores",
  "tfactura_listar_formas_de_pago",
  "tfactura_listar_medios_de_pago",
  "tfactura_listar_monedas",
  "tfactura_listar_puntos_venta",
  "tfactura_listar_depositos",
  "tfactura_listar_listas_de_precios",
  "tfactura_listar_impuestos",
  "tfactura_listar_alicuotas",
  "tfactura_listar_tipos_comprobantes",
  "tfactura_listar_catalogos_impositivos",
  "tfactura_obtener_configuracion_empresa",
  "tfactura_obtener_datos_contribuyente",
  "tfactura_listar_compras",
  "tfactura_listar_ventas",
  "tfactura_obtener_movimiento",
  "tfactura_listar_vencimientos_hoy",
  "tfactura_total_facturacion",
  "tfactura_obtener_saldos_cliente",
  "tfactura_listar_comprobantes_a_cobrar",
  "tfactura_listar_comprobantes_a_pagar",
  "tfactura_listar_pagos_emitidos",
  "tfactura_obtener_info_pago",
  "tfactura_listar_presupuestos",
  "tfactura_obtener_info_presupuesto",
  "tfactura_listar_remitos",
  "tfactura_obtener_info_remito",
  "tfactura_consultar_stock",
  "tfactura_consultar_precios",
  // 14 de escritura
  "tfactura_crear_compra",
  "tfactura_crear_factura",
  "tfactura_crear_credito_debito",
  "tfactura_crear_recibo_cobranza",
  "tfactura_crear_pago",
  "tfactura_crear_presupuesto",
  "tfactura_crear_remito_venta",
  "tfactura_autorizar_movimiento",
  "tfactura_enviar_comprobante_electronico",
  "tfactura_crear_cliente",
  "tfactura_modificar_cliente",
  "tfactura_crear_producto",
  "tfactura_modificar_producto",
  "tfactura_ajuste_stock",
];

// -----------------------------------------------------------------------------
// Suite 1: Pruebas unitarias directas de normalizarYValidarCompra
// -----------------------------------------------------------------------------
async function runValidatorUnitTests() {
  const validatorsUrl = pathToFileURL(
    path.resolve("src/lib/tfactura/validators.ts")
  ).href;
  const { normalizarYValidarCompra } = await import(validatorsUrl);

  // Caso 1: Migración de Impuestos en raíz -> OtrosImpuestos + MonedaCotizacion automática
  {
    const entrada = {
      ProveedorID: 10,
      MonedaID: 1,
      Subtotal: 1000,
      TotalIVA: 210,
      TotalImporte: 1210,
      Impuestos: [
        {
          ImpuestoID: 1,
          AlicuotaImpuestoID: 2,
          Alicuota: 21.0,
          BaseImponible: 1000,
          Importe: 210,
        },
      ],
    };
    const { datos, errores } = normalizarYValidarCompra(entrada);
    assert.equal(errores.length, 0, "Caso 1 no debería arrojar errores");
    assert.equal("Impuestos" in datos, false, "Debe eliminar Impuestos de la raíz");
    assert.equal(Array.isArray(datos.OtrosImpuestos), true, "Debe migrar a OtrosImpuestos");
    assert.equal(datos.OtrosImpuestos.length, 1);
    assert.equal(datos.MonedaCotizacion, 1.0, "Debe autocompletar MonedaCotizacion=1.0");
  }

  // Caso 2: OtrosImpuestos completo con los 5 campos obligatorios
  {
    const entrada = {
      ProveedorID: 10,
      MonedaID: 1,
      MonedaCotizacion: 1.0,
      Subtotal: 2000,
      TotalIVA: 420,
      TotalOtrosImpuestos: 60,
      TotalImporte: 2480,
      OtrosImpuestos: [
        {
          ImpuestoID: 1,
          AlicuotaImpuestoID: 2,
          Alicuota: 21.0,
          BaseImponible: 2000,
          Importe: 420,
        },
        {
          ImpuestoID: 5,
          AlicuotaImpuestoID: 9,
          Alicuota: 3.0,
          BaseImponible: 2000,
          Importe: 60,
        },
      ],
    };
    const { datos, errores } = normalizarYValidarCompra(entrada);
    assert.equal(errores.length, 0, "Caso 2 debe pasar sin errores");
    assert.equal(datos.OtrosImpuestos.length, 2);
  }

  // Caso 3: Bloqueo cuando falta OtrosImpuestos con TotalIVA > 0 (y cuando faltan campos)
  {
    const sinOtros = normalizarYValidarCompra({
      ProveedorID: 10,
      Subtotal: 1000,
      TotalIVA: 210,
      TotalImporte: 1210,
    });
    assert.equal(sinOtros.errores.length, 1, "Debe bloquear si falta OtrosImpuestos con IVA > 0");
    assert.match(sinOtros.errores[0], /OtrosImpuestos/);

    const filaIncompleta = normalizarYValidarCompra({
      ProveedorID: 10,
      Subtotal: 1000,
      TotalIVA: 210,
      TotalImporte: 1210,
      OtrosImpuestos: [{ ImpuestoID: 1, Importe: 210 }],
    });
    assert.equal(filaIncompleta.errores.length, 1, "Debe bloquear si faltan campos en OtrosImpuestos");
    assert.match(filaIncompleta.errores[0], /AlicuotaImpuestoID/);
    assert.match(filaIncompleta.errores[0], /BaseImponible/);
  }

  // Caso 4: Compra sin renglones y sin IVA ni otros impuestos (ej. Factura C)
  {
    const sinIva = normalizarYValidarCompra({
      ProveedorID: 10,
      MonedaID: 1,
      Subtotal: 5000,
      TotalIVA: 0,
      TotalOtrosImpuestos: 0,
      TotalImporte: 5000,
    });
    assert.equal(sinIva.errores.length, 0, "Compra sin IVA no debe exigir OtrosImpuestos");
    assert.equal(sinIva.datos.MonedaCotizacion, 1.0);
  }

  console.log("OK [Suite 1]: 4 casos de normalizarYValidarCompra validados.");
}

// Inicia Next.js en un puerto dedicado con variables de prueba OAuth
async function startLocalServer() {
  const nextCli = path.resolve("node_modules/next/dist/bin/next");
  const child = spawn(
    process.execPath,
    [nextCli, "start", "-H", "127.0.0.1", "-p", String(TEST_PORT)],
    {
      env: {
        ...process.env,
        MCP_OAUTH_CLIENT_ID: TEST_CLIENT_ID,
        MCP_OAUTH_CLIENT_SECRET: TEST_CLIENT_SECRET,
        MCP_OAUTH_JWT_SECRET: TEST_JWT_SECRET,
        MCP_ADMIN_PASSWORD: TEST_ADMIN_PASSWORD,
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  let stderrBuf = "";
  child.stderr.on("data", (chunk) => {
    stderrBuf += chunk.toString();
  });

  // Esperar hasta que el servidor responda
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/.well-known/oauth-authorization-server`);
      if (res.ok) {
        return child;
      }
    } catch {
      // Todavía iniciando
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  child.kill();
  throw new Error(
    `El servidor local no respondió a tiempo en ${BASE_URL}. stderr: ${stderrBuf}`
  );
}

// Helper para enviar solicitudes JSON-RPC al endpoint /mcp
async function callMcp(token, payload) {
  const res = await fetch(`${BASE_URL}/mcp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${token}`,
      "MCP-Protocol-Version": "2025-03-26",
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Puede devolver vacío en notificaciones 202
  }
  return { status: res.status, headers: res.headers, json, text };
}

// -----------------------------------------------------------------------------
// Suite 2: Flujo completo OAuth 2.1 + MCP Streamable HTTP contra el servidor local
// -----------------------------------------------------------------------------
async function runOAuthAndMcpFlowTests() {
  // 1) Descubrimiento RFC 9728 (ambas rutas)
  for (const route of [
    "/.well-known/oauth-protected-resource",
    "/.well-known/oauth-protected-resource/mcp",
  ]) {
    const res = await fetch(`${BASE_URL}${route}`);
    assert.equal(res.status, 200, `${route} debe responder 200`);
    const meta = await res.json();
    assert.equal(meta.resource, `${BASE_URL}/mcp`);
    assert.deepEqual(meta.authorization_servers, [BASE_URL]);
    assert.deepEqual(meta.bearer_methods_supported, ["header"]);
    assert.deepEqual(meta.scopes_supported, ["mcp:read", "mcp:write"]);
  }

  // 2) Descubrimiento RFC 8414
  {
    const res = await fetch(`${BASE_URL}/.well-known/oauth-authorization-server`);
    assert.equal(res.status, 200);
    const meta = await res.json();
    assert.equal(meta.issuer, BASE_URL);
    assert.equal(meta.authorization_endpoint, `${BASE_URL}/api/oauth/authorize`);
    assert.equal(meta.token_endpoint, `${BASE_URL}/api/oauth/token`);
    assert.deepEqual(meta.response_types_supported, ["code"]);
    assert.deepEqual(meta.code_challenge_methods_supported, ["S256"]);
    assert.ok(meta.grant_types_supported.includes("authorization_code"));
    assert.ok(meta.grant_types_supported.includes("refresh_token"));
    assert.ok(meta.grant_types_supported.includes("client_credentials"));
  }

  // 3) Rechazo 401 en /mcp sin token + header WWW-Authenticate RFC 9728
  for (const method of ["POST", "GET", "DELETE"]) {
    const res = await fetch(`${BASE_URL}/mcp`, { method });
    assert.equal(res.status, 401, `${method} /mcp sin token debe devolver 401`);
    const wwwAuth = res.headers.get("www-authenticate") || "";
    assert.equal(
      wwwAuth,
      `Bearer resource_metadata="${BASE_URL}/.well-known/oauth-protected-resource"`,
      "WWW-Authenticate debe respetar RFC 9728"
    );
  }

  // 4) Preflight CORS OPTIONS /mcp
  {
    const res = await fetch(`${BASE_URL}/mcp`, { method: "OPTIONS" });
    assert.equal(res.status, 204);
    const allowHeaders = res.headers.get("access-control-allow-headers") || "";
    assert.match(allowHeaders, /Authorization/);
    assert.match(allowHeaders, /Mcp-Session-Id/);
    assert.match(allowHeaders, /MCP-Protocol-Version/);
  }

  // 5) Authorize GET: rechazar redirect_uri no permitido
  {
    const badUrl = new URL(`${BASE_URL}/api/oauth/authorize`);
    badUrl.searchParams.set("client_id", TEST_CLIENT_ID);
    badUrl.searchParams.set("response_type", "code");
    badUrl.searchParams.set("redirect_uri", "https://evil.example.com/steal");
    const res = await fetch(badUrl, { redirect: "manual" });
    assert.equal(res.status, 400, "Debe rechazar redirect_uri fuera de lista blanca");
  }

  // 6) Authorize GET + POST con PKCE S256
  const codeVerifier = crypto.randomBytes(48).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");
  const state = "estado-oauth-123";

  {
    const authUrl = new URL(`${BASE_URL}/api/oauth/authorize`);
    authUrl.searchParams.set("client_id", TEST_CLIENT_ID);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("redirect_uri", TEST_REDIRECT_URI);
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("scope", "mcp:read mcp:write");
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");

    const getRes = await fetch(authUrl, { redirect: "manual" });
    assert.equal(getRes.status, 200);
    const csp = getRes.headers.get("content-security-policy") || "";
    assert.match(
      csp,
      /form-action 'self' https:/,
      "La CSP debe permitir redirecciones HTTPS post-POST en Chrome"
    );
    const html = await getRes.text();
    assert.match(html, /NEA Revestimientos/);
    assert.match(html, /name="password"/);
  }

  // Contraseña incorrecta -> 401
  {
    const form = new URLSearchParams({
      client_id: TEST_CLIENT_ID,
      response_type: "code",
      redirect_uri: TEST_REDIRECT_URI,
      state,
      scope: "mcp:read mcp:write",
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      password: "clave-incorrecta",
      decision: "approve",
    });
    const res = await fetch(`${BASE_URL}/api/oauth/authorize`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      redirect: "manual",
    });
    assert.equal(res.status, 401, "Contraseña incorrecta debe devolver 401");
  }

  // Contraseña correcta -> 302 con authorization_code firmado
  let authCode = "";
  {
    const form = new URLSearchParams({
      client_id: TEST_CLIENT_ID,
      response_type: "code",
      redirect_uri: TEST_REDIRECT_URI,
      state,
      scope: "mcp:read mcp:write",
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      password: TEST_ADMIN_PASSWORD,
      decision: "approve",
    });
    const res = await fetch(`${BASE_URL}/api/oauth/authorize`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      redirect: "manual",
    });
    assert.equal(res.status, 302, "Autorización aprobada debe redirigir con 302");
    const location = res.headers.get("location") || "";
    const parsed = new URL(location);
    assert.equal(`${parsed.origin}${parsed.pathname}`, TEST_REDIRECT_URI);
    assert.equal(parsed.searchParams.get("state"), state);
    authCode = parsed.searchParams.get("code") || "";
    assert.ok(authCode.length > 20, "Debe emitir authorization_code JWT");
  }

  // 7) Canje en /api/oauth/token: PKCE inválido debe fallar
  {
    const form = new URLSearchParams({
      grant_type: "authorization_code",
      code: authCode,
      redirect_uri: TEST_REDIRECT_URI,
      client_id: TEST_CLIENT_ID,
      client_secret: TEST_CLIENT_SECRET,
      code_verifier: "verifier-incorrecto-de-prueba-con-longitud-suficiente-12345",
    });
    const res = await fetch(`${BASE_URL}/api/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    assert.equal(res.status, 400, "PKCE inválido debe rechazarse con 400");
  }

  // 8) Canje en /api/oauth/token: authorization_code válido (client_secret_post)
  let accessToken = "";
  let refreshToken = "";
  {
    const form = new URLSearchParams({
      grant_type: "authorization_code",
      code: authCode,
      redirect_uri: TEST_REDIRECT_URI,
      client_id: TEST_CLIENT_ID,
      client_secret: TEST_CLIENT_SECRET,
      code_verifier: codeVerifier,
    });
    const res = await fetch(`${BASE_URL}/api/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.token_type, "Bearer");
    assert.equal(data.expires_in, 3600);
    assert.ok(data.access_token);
    assert.ok(data.refresh_token);
    accessToken = data.access_token;
    refreshToken = data.refresh_token;
  }

  // 9) Renovación con refresh_token usando Authorization: Basic (client_secret_basic)
  {
    const basic = Buffer.from(
      `${TEST_CLIENT_ID}:${TEST_CLIENT_SECRET}`,
      "utf8"
    ).toString("base64");
    const res = await fetch(`${BASE_URL}/api/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${basic}`,
      },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.token_type, "Bearer");
    assert.ok(data.access_token);
    assert.ok(data.refresh_token);
    accessToken = data.access_token;
  }

  // 10) Flujo client_credentials
  {
    const res = await fetch(`${BASE_URL}/api/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: TEST_CLIENT_ID,
        client_secret: TEST_CLIENT_SECRET,
        scope: "mcp:read",
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.scope, "mcp:read");
    assert.ok(data.access_token);
  }

  // 11) MCP initialize
  {
    const initResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test-client", version: "1.0.0" },
      },
    });
    assert.equal(initResp.status, 200, `initialize falló: ${initResp.text}`);
    assert.equal(initResp.json?.result?.serverInfo?.name, "TangoFacturaMCP");
    assert.match(
      initResp.json?.result?.instructions || "",
      /OtrosImpuestos/,
      "Las instrucciones del servidor MCP deben incluir las reglas de GEMINI.md"
    );
  }

  // 12) MCP tools/list -> exactamente las 46 tools
  {
    const listResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    });
    assert.equal(listResp.status, 200, `tools/list falló: ${listResp.text}`);
    const tools = listResp.json?.result?.tools || [];
    const names = tools.map((t) => t.name);
    assert.equal(
      names.length,
      46,
      `Se esperaban 46 tools y se recibieron ${names.length}`
    );
    for (const expectedName of EXPECTED_TOOLS) {
      assert.ok(
        names.includes(expectedName),
        `Falta registrar la tool obligatoria: ${expectedName}`
      );
    }
  }

  // 13) MCP tools/call sobre tfactura_crear_compra (sin tocar la API real)
  {
    // 13a: Debe devolver error_validacion=true cuando falta OtrosImpuestos con IVA > 0
    const badCompra = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "tfactura_crear_compra",
        arguments: {
          datos_compra: {
            ProveedorID: 1,
            Subtotal: 1000,
            TotalIVA: 210,
            TotalImporte: 1210,
          },
          confirmado: false,
        },
      },
    });
    assert.equal(badCompra.status, 200);
    const parsedBad = JSON.parse(badCompra.json.result.content[0].text);
    assert.equal(parsedBad.error_validacion, true);

    // 13b: Debe migrar Impuestos -> OtrosImpuestos, completar MonedaCotizacion y pedir confirmación
    const okCompra = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "tfactura_crear_compra",
        arguments: {
          datos_compra: {
            ProveedorID: 1,
            MonedaID: 1,
            Subtotal: 1000,
            TotalIVA: 210,
            TotalImporte: 1210,
            Impuestos: [
              {
                ImpuestoID: 1,
                AlicuotaImpuestoID: 2,
                Alicuota: 21.0,
                BaseImponible: 1000,
                Importe: 210,
              },
            ],
          },
          confirmado: false,
        },
      },
    });
    assert.equal(okCompra.status, 200);
    const parsedOk = JSON.parse(okCompra.json.result.content[0].text);
    assert.equal(parsedOk.requiere_confirmacion, true);
    assert.equal(parsedOk.accion, "CrearCompra");
    assert.equal("Impuestos" in parsedOk.resumen_envio, false);
    assert.equal(parsedOk.resumen_envio.MonedaCotizacion, 1.0);
    assert.equal(parsedOk.resumen_envio.OtrosImpuestos.length, 1);
  }

  // 14) Verificar GET /mcp (405 en stateless) y DELETE /mcp (200) autenticados
  {
    const getRes = await fetch(`${BASE_URL}/mcp`, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.equal(getRes.status, 405);

    const delRes = await fetch(`${BASE_URL}/mcp`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "MCP-Protocol-Version": "2025-03-26",
      },
    });
    assert.equal(delRes.status, 200);
  }

  console.log(
    "OK [Suite 2]: Descubrimiento OAuth 2.1, PKCE S256, tokens, 401 RFC 9728, initialize, 46 tools y validaciones MCP verificados."
  );
}

async function main() {
  await runValidatorUnitTests();

  const serverProcess = await startLocalServer();
  try {
    await runOAuthAndMcpFlowTests();
  } finally {
    serverProcess.kill();
  }

  console.log("TODAS LAS PRUEBAS DEL SERVIDOR MCP PASARON CORRECTAMENTE.");
}

main().catch((error) => {
  console.error("ERROR EN PRUEBAS MCP:", error);
  process.exit(1);
});
