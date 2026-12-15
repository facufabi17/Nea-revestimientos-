// Pruebas automatizadas locales v2.0 para el servidor MCP remoto de Tango Factura Online.
// Valida:
// 1) Todos los validadores previos en src/lib/tfactura/validators.ts
// 2) Descubrimiento OAuth 2.1 (.well-known RFC 9728 y RFC 8414)
// 3) Rechazo 401 con WWW-Authenticate RFC 9728 en /mcp sin token
// 4) Flujo completo OAuth 2.1 (authorize + CSP Chrome + PKCE S256 + token + refresh_token + client_credentials)
// 5) MCP v2.0 Streamable HTTP: initialize (v2.0.0), tools/list (51 tools + annotations),
//    resources/list + resources/read (tfactura://docs y tfactura://docs/CrearCompra),
//    tfactura_listar_documentacion, tfactura_consultar_documentacion y tools/call con validadores.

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

const EXPECTED_READ_TOOLS = [
  "tfactura_listar_documentacion",
  "tfactura_consultar_documentacion",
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
  "tfactura_obtener_config_ajuste_stock",
  "tfactura_listar_compras",
  "tfactura_listar_ventas",
  "tfactura_obtener_movimiento",
  "tfactura_vista_previa_movimiento",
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
  "tfactura_listar_pendientes_remito",
  "tfactura_obtener_info_remito",
  "tfactura_consultar_stock",
  "tfactura_consultar_precios",
];

const EXPECTED_WRITE_TOOLS = [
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

const EXPECTED_TOOLS = [...EXPECTED_READ_TOOLS, ...EXPECTED_WRITE_TOOLS];

// -----------------------------------------------------------------------------
// Suite 1: Pruebas unitarias directas de todos los validadores v2.0
// -----------------------------------------------------------------------------
async function runValidatorUnitTests() {
  const validatorsUrl = pathToFileURL(
    path.resolve("src/lib/tfactura/validators.ts")
  ).href;
  const v = await import(validatorsUrl);

  // Compra: Caso 1 - Migración Impuestos -> OtrosImpuestos + MonedaCotizacion
  {
    const { datos, errores } = v.normalizarYValidarCompra({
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
    });
    assert.equal(errores.length, 0);
    assert.equal("Impuestos" in datos, false);
    assert.equal(datos.OtrosImpuestos.length, 1);
    assert.equal(datos.MonedaCotizacion, 1.0);
  }

  // Compra: Caso 2 - OtrosImpuestos completo
  {
    const { errores } = v.normalizarYValidarCompra({
      ProveedorID: 10,
      MonedaID: 1,
      MonedaCotizacion: 1.0,
      Subtotal: 2000,
      TotalIVA: 420,
      TotalImporte: 2420,
      OtrosImpuestos: [
        {
          ImpuestoID: 1,
          AlicuotaImpuestoID: 2,
          Alicuota: 21.0,
          BaseImponible: 2000,
          Importe: 420,
        },
      ],
    });
    assert.equal(errores.length, 0);
  }

  // Compra: Caso 3 - Bloqueo sin OtrosImpuestos + ProveedorID=0 sin RazonSocial/PerfilImpositivoID
  {
    const sinOtros = v.normalizarYValidarCompra({
      ProveedorID: 0,
      Subtotal: 1000,
      TotalIVA: 210,
      TotalImporte: 1210,
    });
    assert.ok(sinOtros.errores.some((e) => e.includes("RazonSocial")));
    assert.ok(sinOtros.errores.some((e) => e.includes("PerfilImpositivoID")));
    assert.ok(sinOtros.errores.some((e) => e.includes("OtrosImpuestos")));
  }

  // Compra: Caso 4 - Sin IVA
  {
    const { errores, datos } = v.normalizarYValidarCompra({
      ProveedorID: 10,
      MonedaID: 1,
      Subtotal: 5000,
      TotalIVA: 0,
      TotalOtrosImpuestos: 0,
      TotalImporte: 5000,
    });
    assert.equal(errores.length, 0);
    assert.equal(datos.MonedaCotizacion, 1.0);
  }

  // Factura
  {
    const bad = v.normalizarYValidarFactura({ Letra: "Z", Observaciones: "x" });
    assert.equal(bad.datos.Observacion, "x");
    assert.ok(bad.errores.length >= 2);

    const ok = v.normalizarYValidarFactura({
      Letra: "A",
      DetallesMovimiento: [{ ProductoCodigo: "25", Cantidad: 1, Precio: 100 }],
    });
    assert.equal(ok.errores.length, 0);
  }

  // Crédito / Débito
  {
    const bad = v.normalizarYValidarCreditoDebito("credito_por_importe", {
      MovimientoID: 99,
      Importe: 0,
    });
    assert.equal(bad.datos.MovimientoId, 99);
    assert.ok(bad.errores.some((e) => e.includes("Importe")));

    const ok = v.normalizarYValidarCreditoDebito("debito_por_importe", {
      MovimientoId: 99,
      Importe: 500,
    });
    assert.equal(ok.errores.length, 0);
  }

  // Pago y Recibo de cobranza
  {
    const badPago = v.normalizarYValidarPago({ MonedaID: 1 });
    assert.equal(badPago.datos.MonedaCotizacion, 1.0);
    assert.ok(badPago.errores.length >= 4);

    const okCobro = v.normalizarYValidarReciboCobranza({
      ClienteID: 1,
      TipoMovimientoID: 2,
      NumeradorID: 3,
      MediosDePago: [{ CuentaID: 4, Importe: 1000 }],
      ComprobantesACobrar: [{ CuotaMovimientoID: 5, ImporteACobrar: 1000 }],
    });
    assert.equal(okCobro.errores.length, 0);
  }

  // Presupuesto y Remito de venta
  {
    const badPres = v.normalizarYValidarPresupuesto({ NumeradorID: 1 });
    assert.ok(badPres.errores.length >= 2);

    const badRem = v.normalizarYValidarRemitoVenta({
      TipoMovimientoID: 1,
      NumeradorID: 2,
      VendedorUsuarioSistemaID: 3,
      PerfilImpositivoID: 4,
      ClienteID: 0,
      EsValorizado: true,
    });
    assert.ok(badRem.errores.some((e) => e.includes("RazonSocial")));
    assert.ok(badRem.errores.some((e) => e.includes("MonedaID")));
    assert.ok(badRem.errores.some((e) => e.includes("Renglones")));
  }

  // Ajuste de stock
  {
    const badAj = v.normalizarYValidarAjusteStock({
      TipoComprobanteID: 10,
      TalonarioID: 20,
      Ajustes: [
        {
          CodigoDeposito: "DEP1",
          CodigoProducto: "25",
          Cantidad: 5,
          TipoAjuste: "invalido",
        },
      ],
    });
    assert.equal(badAj.datos.TipoComprobanteId, 10);
    assert.equal(badAj.datos.TalonarioId, 20);
    assert.ok(badAj.errores.some((e) => e.includes("TipoAjuste")));
  }

  // Envío, Cliente y Producto
  {
    const badEnv = v.normalizarYValidarEnvio({ MovimientoID: 123 });
    assert.equal(badEnv.datos.MovimientoId, 123);
    assert.ok(badEnv.errores.some((e) => e.includes("ClienteEmail")));

    const badCli = v.validarCliente({ ClientePerfil: 9 }, true);
    assert.ok(badCli.errores.length === 3);

    const badProd = v.validarProducto({}, true);
    assert.ok(badProd.errores.length === 2);

    const respErr = v.respuestaErrorValidacion("CrearPago", ["err"], {}, "CrearPago");
    assert.equal(respErr.error_validacion, true);
    assert.match(respErr.sugerencia, /tfactura_consultar_documentacion\('CrearPago'\)/);
  }

  console.log("OK [Suite 1]: Todos los validadores previos v2.0 verificados.");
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
// Suite 2: Flujo completo OAuth 2.1 + MCP v2.0 Streamable HTTP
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
  }

  // 3) Rechazo 401 en /mcp sin token + header WWW-Authenticate RFC 9728
  for (const method of ["POST", "GET", "DELETE"]) {
    const res = await fetch(`${BASE_URL}/mcp`, { method });
    assert.equal(res.status, 401, `${method} /mcp sin token debe devolver 401`);
    const wwwAuth = res.headers.get("www-authenticate") || "";
    assert.equal(
      wwwAuth,
      `Bearer resource_metadata="${BASE_URL}/.well-known/oauth-protected-resource"`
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
    assert.equal(res.status, 400);
  }

  // 6) Authorize GET + POST con PKCE S256
  const codeVerifier = crypto.randomBytes(48).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");
  const state = "estado-oauth-v2";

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
    assert.match(csp, /form-action 'self' https:/);
  }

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
    assert.equal(res.status, 302);
    const parsed = new URL(res.headers.get("location") || "");
    assert.equal(parsed.searchParams.get("state"), state);
    authCode = parsed.searchParams.get("code") || "";
    assert.ok(authCode.length > 20);
  }

  // 7) Canje en /api/oauth/token + refresh_token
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
    accessToken = data.access_token;
    refreshToken = data.refresh_token;
    assert.ok(accessToken && refreshToken);
  }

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
    accessToken = data.access_token;
  }

  // 8) MCP initialize (v2.0.0 + instrucciones)
  {
    const initResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test-client", version: "2.0.0" },
      },
    });
    assert.equal(initResp.status, 200, `initialize falló: ${initResp.text}`);
    assert.equal(initResp.json?.result?.serverInfo?.name, "TangoFacturaMCP");
    assert.equal(initResp.json?.result?.serverInfo?.version, "2.0.0");
    assert.match(
      initResp.json?.result?.instructions || "",
      /tfactura_consultar_documentacion/
    );
  }

  // 9) MCP tools/list -> 51 tools exactas + Tool Annotations
  {
    const listResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    });
    assert.equal(listResp.status, 200, `tools/list falló: ${listResp.text}`);
    const tools = listResp.json?.result?.tools || [];
    const byName = new Map(tools.map((t) => [t.name, t]));
    assert.equal(
      tools.length,
      51,
      `Se esperaban 51 tools y se recibieron ${tools.length}`
    );
    for (const expectedName of EXPECTED_TOOLS) {
      assert.ok(byName.has(expectedName), `Falta la tool: ${expectedName}`);
    }
    for (const readTool of EXPECTED_READ_TOOLS) {
      assert.equal(
        byName.get(readTool)?.annotations?.readOnlyHint,
        true,
        `${readTool} debe tener readOnlyHint=true`
      );
    }
    for (const writeTool of EXPECTED_WRITE_TOOLS) {
      assert.equal(
        byName.get(writeTool)?.annotations?.readOnlyHint,
        false,
        `${writeTool} debe tener readOnlyHint=false`
      );
    }
    assert.equal(
      byName.get("tfactura_autorizar_movimiento")?.annotations?.destructiveHint,
      true,
      "tfactura_autorizar_movimiento debe tener destructiveHint=true"
    );
  }

  // 10) MCP resources/list y resources/read (tfactura://docs y tfactura://docs/CrearCompra)
  {
    const resList = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 3,
      method: "resources/list",
      params: {},
    });
    assert.equal(resList.status, 200, `resources/list falló: ${resList.text}`);
    const uris = (resList.json?.result?.resources || []).map((r) => r.uri);
    assert.ok(uris.includes("tfactura://docs"), "Debe listar recurso tfactura://docs");
    assert.ok(
      uris.includes("tfactura://docs/CrearCompra"),
      "Debe listar recurso tfactura://docs/CrearCompra"
    );

    const readIndex = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 4,
      method: "resources/read",
      params: { uri: "tfactura://docs" },
    });
    assert.equal(readIndex.status, 200);
    const indexText = readIndex.json?.result?.contents?.[0]?.text || "";
    assert.match(indexText, /CrearCompra/);
    assert.match(indexText, /AjusteStock/);

    const readDoc = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 5,
      method: "resources/read",
      params: { uri: "tfactura://docs/CrearCompra" },
    });
    assert.equal(readDoc.status, 200);
    const docText = readDoc.json?.result?.contents?.[0]?.text || "";
    assert.match(docText, /CrearCompra/);
    assert.match(docText, /OtrosImpuestos/);
  }

  // 11) MCP tools/call: documentación oficial embebida
  {
    const listarResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "tfactura_listar_documentacion",
        arguments: {},
      },
    });
    assert.equal(listarResp.status, 200);
    const listarData = JSON.parse(listarResp.json.result.content[0].text);
    assert.equal(listarData.total, 95, "Debe listar los 95 endpoints oficiales");

    const consultarResp = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: {
        name: "tfactura_consultar_documentacion",
        arguments: {
          endpoint_o_tool: "tfactura_crear_compra",
          solo_request: true,
        },
      },
    });
    assert.equal(consultarResp.status, 200);
    const consultarData = JSON.parse(consultarResp.json.result.content[0].text);
    assert.equal(consultarData.total_documentos, 1);
    assert.equal(consultarData.documentos[0].endpoint, "CrearCompra");
    assert.match(consultarData.documentos[0].documentacion, /ProveedorID/);
    assert.equal(
      consultarData.documentos[0].documentacion.includes(
        "## Información del Response"
      ),
      false,
      "Con solo_request=true debe omitir la sección de Response"
    );
  }

  // 12) MCP tools/call: validadores previos con sugerencia de autocorrección y confirmación
  {
    const badCompra = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 8,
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
    assert.match(
      parsedBad.sugerencia || "",
      /tfactura_consultar_documentacion\('CrearCompra'\)/
    );

    const badAjuste = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 9,
      method: "tools/call",
      params: {
        name: "tfactura_ajuste_stock",
        arguments: {
          datos_ajuste: {},
          confirmado: false,
        },
      },
    });
    assert.equal(badAjuste.status, 200);
    const parsedAj = JSON.parse(badAjuste.json.result.content[0].text);
    assert.equal(parsedAj.error_validacion, true);
    assert.match(
      parsedAj.sugerencia || "",
      /tfactura_consultar_documentacion\('AjusteStock'\)/
    );

    const okCompra = await callMcp(accessToken, {
      jsonrpc: "2.0",
      id: 10,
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
    assert.equal("Impuestos" in parsedOk.resumen_envio, false);
    assert.equal(parsedOk.resumen_envio.MonedaCotizacion, 1.0);
  }

  console.log(
    "OK [Suite 2]: OAuth 2.1, MCP v2.0 (51 tools + annotations), recursos tfactura://docs (95 docs) y validaciones verificados."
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

  console.log("TODAS LAS PRUEBAS DEL SERVIDOR MCP v2.0 PASARON CORRECTAMENTE.");
}

main().catch((error) => {
  console.error("ERROR EN PRUEBAS MCP:", error);
  process.exit(1);
});
