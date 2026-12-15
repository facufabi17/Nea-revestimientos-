import docsDataJson from "@/lib/tfactura/docs-data.json";

// Acceso estático (sin filesystem) a la documentación oficial de los 95 endpoints
// de Tango Factura Online, compatible 100% con Vercel Serverless.

export interface DocEndpointEntry {
  archivo: string;
  documentacionCompleta: string;
  documentacionRequest: string;
}

const DOCS_DATA: Record<string, DocEndpointEntry> =
  docsDataJson as Record<string, DocEndpointEntry>;

// Mapa oficial de cada tool MCP a los endpoints de Tango Factura documentados
export const MAPA_TOOL_A_ENDPOINTS: Record<string, string[]> = {
  tfactura_listar_productos: ["ListarProductos"],
  tfactura_listar_conceptos: ["ListarConceptos"],
  tfactura_listar_clientes: ["ListarClientes"],
  tfactura_listar_proveedores: ["ListarProveedores"],
  tfactura_listar_formas_de_pago: ["ListarFormasDePago"],
  tfactura_listar_medios_de_pago: ["ListarMediosDePago"],
  tfactura_listar_monedas: ["ListarMonedas"],
  tfactura_listar_puntos_venta: ["ListarPuntosVenta"],
  tfactura_listar_depositos: ["ListarDepositos"],
  tfactura_listar_listas_de_precios: ["ListarListasDePrecios"],
  tfactura_listar_impuestos: ["ListarImpuestos"],
  tfactura_listar_alicuotas: ["ListarAlicuotas"],
  tfactura_listar_tipos_comprobantes: [
    "ListarTipoComprobantesCompras",
    "ListarTipoComprobantesCobranzas",
    "ListarTipoComprobantesPagos",
    "ListarTipoComprobantesPresupuesto",
    "ListarTipoComprobantesRemitosVenta",
  ],
  tfactura_listar_catalogos_impositivos: [
    "ListarPerfilesImpositivos",
    "ListarPerfilesFacturacion",
    "ListarCategoriasImpositivas",
    "ListarTiposDocumento",
    "ListarProvincias",
    "ListarEstados",
    "ListarImpuestosIIBB",
    "ListarVendedorUsuarioSistema",
    "ListarTransportes",
    "ListarChequerasPropio",
  ],
  tfactura_obtener_configuracion_empresa: [
    "ObtenerConfiguracionEmpresa",
    "ObtenerCategoriaImpositivaEmpresa",
  ],
  tfactura_obtener_datos_contribuyente: ["ObtenerDatosContribuyente"],
  tfactura_obtener_config_ajuste_stock: [
    "ObtenerTipoComprobanteAjusteStock",
    "ObtenerTalonarioAjusteStock",
  ],
  tfactura_listar_compras: ["ListarMovimientosCompras"],
  tfactura_listar_ventas: ["ListarMovimientos"],
  tfactura_obtener_movimiento: [
    "ObtenerInfoMovimiento",
    "ObtenerInfoMovimientosPorNroFactura",
  ],
  tfactura_vista_previa_movimiento: ["VistaPreviaMovimiento"],
  tfactura_listar_vencimientos_hoy: ["ListarMovimientosQueVencenHoy"],
  tfactura_total_facturacion: ["TotalFacturacionMovimientos"],
  tfactura_obtener_saldos_cliente: ["ObtenerSaldosCliente"],
  tfactura_listar_comprobantes_a_cobrar: ["ListarComprobantesACobrar"],
  tfactura_listar_comprobantes_a_pagar: ["ListarComprobantesAPagar"],
  tfactura_listar_pagos_emitidos: ["ListarPagosEmitidos"],
  tfactura_obtener_info_pago: ["ObtenerInfoPago"],
  tfactura_listar_presupuestos: ["ListarPresupuestos"],
  tfactura_obtener_info_presupuesto: ["ObtenerInfoPresupuesto"],
  tfactura_listar_remitos: ["ListarRemitosVentas", "ListarRemitosCompras"],
  tfactura_listar_pendientes_remito: [
    "ListarComprobantesPendientesDeRemitir",
    "ListarRemitosHabilitadosParaDevolucion",
  ],
  tfactura_obtener_info_remito: ["ObtenerInfoRemito"],
  tfactura_consultar_stock: [
    "GetStockPorConcepto",
    "GetStockPorDeposito",
    "GetStockPorDepositoConcepto",
  ],
  tfactura_consultar_precios: [
    "GetPreciosPorConcepto",
    "GetPreciosPorLista",
    "GetPrecioPorListaConcepto",
  ],
  tfactura_crear_compra: ["CrearCompra"],
  tfactura_crear_factura: ["CrearFactura"],
  tfactura_crear_credito_debito: [
    "CrearCredito",
    "CrearCreditoPorImporte",
    "CrearCreditoACuenta",
    "CrearDebitoPorImporte",
  ],
  tfactura_crear_recibo_cobranza: ["CrearReciboCobranza"],
  tfactura_crear_pago: ["CrearPago"],
  tfactura_crear_presupuesto: ["CrearPresupuesto"],
  tfactura_crear_remito_venta: ["CrearRemitoVenta"],
  tfactura_autorizar_movimiento: ["AutorizarMovimiento"],
  tfactura_enviar_comprobante_electronico: ["EnviarComprobanteElectronico"],
  tfactura_crear_cliente: ["CrearCliente"],
  tfactura_modificar_cliente: ["ModificarCliente"],
  tfactura_crear_producto: ["CrearProducto"],
  tfactura_modificar_producto: ["ModificarProducto"],
  tfactura_ajuste_stock: ["AjusteStock"],
};

// Índice insensible a mayúsculas -> nombre exacto del endpoint
const ENDPOINT_POR_LOWER: Record<string, string> = Object.keys(
  DOCS_DATA
).reduce<Record<string, string>>((acc, ep) => {
  acc[ep.toLowerCase()] = ep;
  return acc;
}, {});

export function obtenerTodosLosEndpointsDocumentados(): string[] {
  return Object.keys(DOCS_DATA);
}

export function toolsParaEndpoint(endpoint: string): string[] {
  return Object.entries(MAPA_TOOL_A_ENDPOINTS)
    .filter(([, eps]) => eps.includes(endpoint))
    .map(([toolName]) => toolName);
}

// Implementación de tfactura_listar_documentacion
export function listarDocumentacionTfactura(buscar?: string | null) {
  const endpoints = Object.keys(DOCS_DATA);
  const filtro = (buscar ?? "").trim().toLowerCase();

  const resultados = endpoints
    .map((endpoint) => {
      const entry = DOCS_DATA[endpoint]!;
      const tools = toolsParaEndpoint(endpoint);
      return {
        endpoint,
        archivo: entry.archivo,
        tools_mcp: tools,
      };
    })
    .filter((item) => {
      if (!filtro) return true;
      return (
        item.endpoint.toLowerCase().includes(filtro) ||
        item.tools_mcp.some((t) => t.toLowerCase().includes(filtro))
      );
    });

  return {
    total: resultados.length,
    filtro: buscar ?? null,
    endpoints: resultados,
    como_consultar:
      "Llamá a tfactura_consultar_documentacion(endpoint_o_tool) pasando el nombre del endpoint (ej: 'CrearPago') o de la tool (ej: 'tfactura_crear_pago').",
  };
}

// Implementación de tfactura_consultar_documentacion
export function consultarDocumentacionTfactura(
  endpointOTool: string,
  soloRequest = true
) {
  const clave = endpointOTool.trim();
  const claveLower = clave.toLowerCase();
  let endpointsObjetivo: string[] = [];

  // 1) Coincidencia exacta por nombre de tool MCP (con o sin prefijo tfactura_)
  if (claveLower in MAPA_TOOL_A_ENDPOINTS) {
    endpointsObjetivo = MAPA_TOOL_A_ENDPOINTS[claveLower]!;
  } else if (`tfactura_${claveLower}` in MAPA_TOOL_A_ENDPOINTS) {
    endpointsObjetivo = MAPA_TOOL_A_ENDPOINTS[`tfactura_${claveLower}`]!;
  } else if (claveLower in ENDPOINT_POR_LOWER) {
    // 2) Coincidencia exacta insensible a mayúsculas por endpoint
    endpointsObjetivo = [ENDPOINT_POR_LOWER[claveLower]!];
  } else {
    // 3) Coincidencia parcial por endpoint
    const parciales = Object.keys(DOCS_DATA).filter((ep) =>
      ep.toLowerCase().includes(claveLower)
    );
    if (parciales.length === 1) {
      endpointsObjetivo = parciales;
    } else if (parciales.length > 1) {
      return {
        coincidencias_multiples: parciales,
        mensaje: "Especificá uno de los endpoints exactos listados.",
      };
    }
  }

  if (endpointsObjetivo.length === 0) {
    return {
      error: `No se encontró documentación para '${endpointOTool}'.`,
      sugerencia:
        "Usá tfactura_listar_documentacion(buscar='...') para ver los nombres disponibles.",
    };
  }

  const documentos = endpointsObjetivo
    .map((endpoint) => {
      const entry = DOCS_DATA[endpoint];
      if (!entry) return null;
      return {
        endpoint,
        archivo: entry.archivo,
        tools_mcp: toolsParaEndpoint(endpoint),
        documentacion: soloRequest
          ? entry.documentacionRequest
          : entry.documentacionCompleta,
      };
    })
    .filter((doc): doc is NonNullable<typeof doc> => doc !== null);

  return {
    consulta: endpointOTool,
    total_documentos: documentos.length,
    documentos,
  };
}

// Contenido del recurso MCP tfactura://docs
export function renderIndiceDocsMarkdown(): string {
  const lineas = ["# Documentación oficial de Tango Factura Online", ""];
  for (const [endpoint, entry] of Object.entries(DOCS_DATA)) {
    const tools = toolsParaEndpoint(endpoint).join(", ") || "sin tool directa";
    lineas.push(`- \`${endpoint}\` (${entry.archivo}) -> ${tools}`);
  }
  return lineas.join("\n");
}

// Contenido del recurso MCP tfactura://docs/{endpoint}
export function renderDocEndpointMarkdown(endpoint: string): string {
  const exacto = ENDPOINT_POR_LOWER[endpoint.trim().toLowerCase()];
  if (!exacto) {
    return `No se encontró documentación para el endpoint '${endpoint}'.`;
  }
  return DOCS_DATA[exacto]!.documentacionCompleta;
}
