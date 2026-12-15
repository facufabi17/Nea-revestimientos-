import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { postTfactura } from "@/lib/tfactura/client";
import {
  consultarDocumentacionTfactura,
  listarDocumentacionTfactura,
  obtenerTodosLosEndpointsDocumentados,
  renderDocEndpointMarkdown,
  renderIndiceDocsMarkdown,
} from "@/lib/tfactura/docs";
import { TFACTURA_MCP_INSTRUCTIONS } from "@/lib/tfactura/instructions";
import {
  normalizarYValidarAjusteStock,
  normalizarYValidarCompra,
  normalizarYValidarCreditoDebito,
  normalizarYValidarEnvio,
  normalizarYValidarFactura,
  normalizarYValidarPago,
  normalizarYValidarPresupuesto,
  normalizarYValidarReciboCobranza,
  normalizarYValidarRemitoVenta,
  respuestaErrorValidacion,
  respuestaRequiereConfirmacion,
  validarCliente,
  validarProducto,
} from "@/lib/tfactura/validators";

// Registro completo v2.0 de las 51 tools de Tango Factura Online (37 de solo lectura + 14 de escritura)
// y recursos MCP de documentación oficial (tfactura://docs y tfactura://docs/{endpoint}),
// 100% equivalente a mcp_tfactura.py v2.0 y optimizado para Vercel Serverless + Gemini.

// Lista oficial de las 51 tools MCP (útil para auditoría y pruebas automatizadas)
export const TFACTURA_TOOL_NAMES = [
  // 2 tools de documentación oficial embebida
  "tfactura_listar_documentacion",
  "tfactura_consultar_documentacion",
  // 17 tools de solo lectura - catálogos, configuración y padrón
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
  // 16 tools de solo lectura - comprobantes, compras, ventas, saldos y tesorería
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
  // 2 tools de solo lectura - stock y precios
  "tfactura_consultar_stock",
  "tfactura_consultar_precios",
  // 14 tools de escritura (todas con confirmado=false por defecto)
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
] as const;

// Esquemas reutilizables compatibles con Zod v4 y JSON Schema de MCP
const jsonObjectSchema = z.record(z.string(), z.unknown());
const optionalFiltersSchema = jsonObjectSchema
  .nullable()
  .optional()
  .describe(
    "Filtros opcionales en formato JSON según el endpoint oficial de Tango Factura."
  );
const confirmadoSchema = z
  .boolean()
  .optional()
  .default(false)
  .describe(
    "Debe ser false en el primer intento para previsualizar el resumen. Usar true SOLO tras confirmación explícita del usuario."
  );

// Tool Annotations estándar MCP
const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const LOCAL_DOCS_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const WRITE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
} as const;

const DESTRUCTIVE_WRITE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: false,
  openWorldHint: true,
} as const;

// Formatea cualquier respuesta de tool como contenido textual JSON estándar de MCP
function okJson(data: unknown): CallToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

// Envuelve ejecuciones asíncronas devolviendo errores estructurados sin filtrar secretos
async function ejecutarSeguro(
  fn: () => Promise<unknown>
): Promise<CallToolResult> {
  try {
    const resultado = await fn();
    return okJson(resultado);
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error inesperado al comunicarse con Tango Factura Online.";
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: JSON.stringify({ error: mensaje }, null, 2),
        },
      ],
    };
  }
}

// Crea una instancia nueva y stateless del servidor MCP v2.0 con las 51 tools y recursos de documentación
export function createTangoFacturaMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: "TangoFacturaMCP",
      title: "Tango Factura Online MCP",
      version: "2.0.0",
    },
    {
      instructions: TFACTURA_MCP_INSTRUCTIONS,
    }
  );

  // ==========================================================================
  // RECURSOS MCP DE DOCUMENTACIÓN OFICIAL (tfactura://docs)
  // ==========================================================================

  server.registerResource(
    "tfactura_docs_indice",
    "tfactura://docs",
    {
      title: "Índice de documentación oficial de Tango Factura Online",
      description:
        "Lista los 95 endpoints oficiales de Tango Factura Online y su correspondencia con las tools del MCP.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: renderIndiceDocsMarkdown(),
        },
      ],
    })
  );

  server.registerResource(
    "tfactura_docs_endpoint",
    new ResourceTemplate("tfactura://docs/{endpoint}", {
      list: async () => ({
        resources: obtenerTodosLosEndpointsDocumentados().map((endpoint) => ({
          uri: `tfactura://docs/${endpoint}`,
          name: endpoint,
          description: `Documentación oficial del endpoint ${endpoint} de Tango Factura Online.`,
          mimeType: "text/markdown",
        })),
      }),
    }),
    {
      title: "Documentación oficial por endpoint de Tango Factura",
      description:
        "Devuelve el Markdown oficial limpio de un endpoint específico de Tango Factura Online.",
      mimeType: "text/markdown",
    },
    async (uri, variables) => {
      const rawEndpoint = variables.endpoint;
      const endpoint = Array.isArray(rawEndpoint)
        ? (rawEndpoint[0] ?? "")
        : String(rawEndpoint ?? "");
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: renderDocEndpointMarkdown(endpoint),
          },
        ],
      };
    }
  );

  // ==========================================================================
  // TOOLS DE DOCUMENTACIÓN OFICIAL EMBEBIDA (2)
  // ==========================================================================

  server.registerTool(
    "tfactura_listar_documentacion",
    {
      description:
        "Lista la documentación oficial de los 95 endpoints de la API de Tango Factura embebida en el servidor y su correspondencia con las tools del MCP (solo lectura). Usá 'buscar' para filtrar por palabra clave (ej: 'compra', 'pago', 'stock', 'remito', 'credito').",
      inputSchema: {
        buscar: z
          .string()
          .nullable()
          .optional()
          .describe("Palabra clave opcional para filtrar endpoints o tools."),
      },
      annotations: LOCAL_DOCS_ANNOTATIONS,
    },
    async ({ buscar }) => okJson(listarDocumentacionTfactura(buscar))
  );

  server.registerTool(
    "tfactura_consultar_documentacion",
    {
      description:
        "Consulta la documentación oficial exacta de Tango Factura Online antes de armar cualquier movimiento o consulta con filtros específicos (solo lectura). Acepta el nombre de una tool MCP (ej: 'tfactura_crear_compra', 'tfactura_crear_pago', 'tfactura_ajuste_stock') o el nombre de un endpoint oficial (ej: 'CrearCompra', 'CrearRemitoVenta', 'ListarMovimientosCompras'). Con solo_request=true devuelve únicamente parámetros, reglas y ejemplo de request.",
      inputSchema: {
        endpoint_o_tool: z
          .string()
          .min(1)
          .describe("Nombre del endpoint oficial o de la tool MCP."),
        solo_request: z
          .boolean()
          .optional()
          .default(true)
          .describe(
            "Si es true (por defecto), devuelve solo parámetros, reglas y ejemplo de request."
          ),
      },
      annotations: LOCAL_DOCS_ANNOTATIONS,
    },
    async ({ endpoint_o_tool, solo_request }) =>
      okJson(consultarDocumentacionTfactura(endpoint_o_tool, solo_request))
  );

  // ==========================================================================
  // TOOLS DE SOLO LECTURA - CATÁLOGOS, CONFIGURACIÓN Y PADRÓN (17)
  // ==========================================================================

  server.registerTool(
    "tfactura_listar_productos",
    {
      description:
        "Consulta el listado de productos en Tango Factura Online (solo lectura). Filtros oficiales (ListarProductos): Filtro (string, busca por código/nombre), ConCodigo (bool), Publicados (bool).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarProductos", filtros))
  );

  server.registerTool(
    "tfactura_listar_conceptos",
    {
      description:
        "Consulta el listado de conceptos/ítems (para obtener ConceptoID y verificar ConceptoControlaStock en compras y ventas). Filtros oficiales (ListarConceptos): Tope (int, cantidad máxima de registros).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarConceptos", filtros))
  );

  server.registerTool(
    "tfactura_listar_clientes",
    {
      description:
        "Consulta el listado de clientes en Tango Factura Online para obtener ClienteID y prevenir duplicados (solo lectura). Filtros oficiales (ListarClientes): Filtro (string, busca por nombre/código/documento).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarClientes", filtros))
  );

  server.registerTool(
    "tfactura_listar_proveedores",
    {
      description:
        "Consulta el listado de proveedores para obtener ProveedorID y datos fiscales evitando duplicados (solo lectura). Filtros oficiales (ListarProveedores): Filtro (string), Tope (int).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarProveedores", filtros))
  );

  server.registerTool(
    "tfactura_listar_formas_de_pago",
    {
      description:
        "Consulta las formas de pago disponibles (Contado, Cuenta corriente, Contado mostrador, etc.) y si tienen EsContadoMostrador (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarFormasDePago", filtros))
  );

  server.registerTool(
    "tfactura_listar_medios_de_pago",
    {
      description:
        "Consulta los medios de pago y cuentas de Tesorería (Efectivo/Caja, Banco, etc.) para obtener CuentaID (solo lectura). Filtros oficiales (ListarMediosDePago): MonedaID (int, opcional).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarMediosDePago", filtros))
  );

  server.registerTool(
    "tfactura_listar_monedas",
    {
      description:
        "Consulta las monedas configuradas en la cuenta (Pesos, Dólares, etc.) para obtener MonedaID (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarMonedas", filtros))
  );

  server.registerTool(
    "tfactura_listar_puntos_venta",
    {
      description:
        "Consulta los puntos de venta habilitados en Tango Factura Online (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarPuntosVenta", filtros))
  );

  server.registerTool(
    "tfactura_listar_depositos",
    {
      description:
        "Consulta los depósitos disponibles para stock y comprobantes (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarDepositos", filtros))
  );

  server.registerTool(
    "tfactura_listar_listas_de_precios",
    {
      description: "Consulta las listas de precios vigentes (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarListasDePrecios", filtros))
  );

  // Corrección de contrato #3: ListarImpuestos requiere TipoImpuestoID (1..5); sin filtros consolida los 5 tipos
  server.registerTool(
    "tfactura_listar_impuestos",
    {
      description:
        "Consulta los impuestos configurados en la empresa (para obtener ImpuestoID, solo lectura). Contrato oficial (ListarImpuestos): recibe TipoImpuestoID (1=IVA, 2=Percepciones IIBB, 3=Otros, 4=Impuestos internos, 5=Percepción IVA). Si no se indica tipo_impuesto_id ni filtros, consulta automáticamente los 5 tipos y consolida la lista en Data y PorTipo.",
      inputSchema: {
        filtros: optionalFiltersSchema,
        tipo_impuesto_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe(
            "TipoImpuestoID oficial: 1=IVA, 2=Percepciones IIBB, 3=Otros, 4=Impuestos internos, 5=Percepción IVA."
          ),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros, tipo_impuesto_id }) =>
      ejecutarSeguro(async () => {
        if (tipo_impuesto_id !== undefined && tipo_impuesto_id !== null) {
          return postTfactura("ListarImpuestos", {
            TipoImpuestoID: tipo_impuesto_id,
          });
        }
        if (filtros && Object.keys(filtros).length > 0) {
          return postTfactura("ListarImpuestos", filtros);
        }

        const tipos: Array<[number, string]> = [
          [1, "IVA"],
          [2, "Percepciones IIBB"],
          [3, "Otros"],
          [4, "Impuestos internos"],
          [5, "Percepción IVA"],
        ];

        const respuestas = await Promise.all(
          tipos.map(async ([tid, nombre]) => {
            const resp = await postTfactura("ListarImpuestos", {
              TipoImpuestoID: tid,
            });
            return { tid, nombre, resp };
          })
        );

        const consolidado: Array<Record<string, unknown>> = [];
        const porTipo: Record<string, unknown> = {};

        for (const { tid, nombre, resp } of respuestas) {
          const items = Array.isArray(resp.Data) ? resp.Data : [];
          for (const item of items) {
            if (item && typeof item === "object" && !Array.isArray(item)) {
              consolidado.push({
                ...(item as Record<string, unknown>),
                TipoImpuestoID: tid,
                TipoImpuestoNombre: nombre,
              });
            }
          }
          porTipo[`${tid}_${nombre}`] = items;
        }

        return {
          CodigoError: 0,
          Error: [],
          Data: consolidado,
          PorTipo: porTipo,
        };
      })
  );

  server.registerTool(
    "tfactura_listar_alicuotas",
    {
      description:
        "Consulta las alícuotas de IVA e impuestos disponibles para obtener AlicuotaImpuestoID e ImpuestoID (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarAlicuotas", filtros))
  );

  server.registerTool(
    "tfactura_listar_tipos_comprobantes",
    {
      description:
        "Consulta los tipos de comprobante y talonarios (TipoMovimientoID y NumeradorID) según categoría: 'compras', 'cobranzas', 'pagos', 'presupuestos' o 'remitos_venta' (solo lectura).",
      inputSchema: {
        categoria: z.enum([
          "compras",
          "cobranzas",
          "pagos",
          "presupuestos",
          "remitos_venta",
        ]),
        filtros: optionalFiltersSchema,
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ categoria, filtros }) => {
      const mapaEndpoints = {
        compras: "ListarTipoComprobantesCompras",
        cobranzas: "ListarTipoComprobantesCobranzas",
        pagos: "ListarTipoComprobantesPagos",
        presupuestos: "ListarTipoComprobantesPresupuesto",
        remitos_venta: "ListarTipoComprobantesRemitosVenta",
      } as const;
      return ejecutarSeguro(() =>
        postTfactura(mapaEndpoints[categoria], filtros)
      );
    }
  );

  server.registerTool(
    "tfactura_listar_catalogos_impositivos",
    {
      description:
        "Consulta catálogos auxiliares de configuración e impuestos de Tango Factura Online (solo lectura).",
      inputSchema: {
        tipo: z.enum([
          "perfiles_impositivos",
          "perfiles_facturacion",
          "categorias_impositivas",
          "tipos_documento",
          "provincias",
          "estados",
          "impuestos_iibb",
          "vendedores",
          "transportes",
          "chequeras",
        ]),
        filtros: optionalFiltersSchema,
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ tipo, filtros }) => {
      const mapaEndpoints = {
        perfiles_impositivos: "ListarPerfilesImpositivos",
        perfiles_facturacion: "ListarPerfilesFacturacion",
        categorias_impositivas: "ListarCategoriasImpositivas",
        tipos_documento: "ListarTiposDocumento",
        provincias: "ListarProvincias",
        estados: "ListarEstados",
        impuestos_iibb: "ListarImpuestosIIBB",
        vendedores: "ListarVendedorUsuarioSistema",
        transportes: "ListarTransportes",
        chequeras: "ListarChequerasPropio",
      } as const;
      return ejecutarSeguro(() => postTfactura(mapaEndpoints[tipo], filtros));
    }
  );

  server.registerTool(
    "tfactura_obtener_configuracion_empresa",
    {
      description:
        "Obtiene la configuración general y categoría impositiva de la empresa actual (solo lectura).",
      inputSchema: {},
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async () =>
      ejecutarSeguro(async () => {
        const [configuracion, categoriaImpositiva] = await Promise.all([
          postTfactura("ObtenerConfiguracionEmpresa", {}),
          postTfactura("ObtenerCategoriaImpositivaEmpresa", {}),
        ]);
        return {
          configuracion,
          categoria_impositiva: categoriaImpositiva,
        };
      })
  );

  // Corrección de contrato #4: ObtenerDatosContribuyente usa TipoDocumentoCodigo + NroDocumento
  server.registerTool(
    "tfactura_obtener_datos_contribuyente",
    {
      description:
        "Consulta los datos fiscales de un contribuyente en AFIP/ARCA (solo lectura). Contrato oficial (ObtenerDatosContribuyente): cuit (se envía como NroDocumento, ej. '30-63165881-0' o '30631658810') y tipo_documento_codigo (1=DNI, 2=CUIT por defecto, 3=CI, 4=LE, 5=LC, 6=CUIL).",
      inputSchema: {
        cuit: z
          .string()
          .min(1)
          .describe("Número de CUIT o documento del contribuyente."),
        tipo_documento_codigo: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe(
            "TipoDocumentoCodigo: 1=DNI, 2=CUIT (por defecto), 3=CI, 4=LE, 5=LC, 6=CUIL."
          ),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ cuit, tipo_documento_codigo }) =>
      ejecutarSeguro(() =>
        postTfactura("ObtenerDatosContribuyente", {
          TipoDocumentoCodigo: tipo_documento_codigo ?? 2,
          NroDocumento: cuit,
        })
      )
  );

  // Nueva tool #3: configuración de tipos y talonarios para AjusteStock
  server.registerTool(
    "tfactura_obtener_config_ajuste_stock",
    {
      description:
        "Obtiene los TipoComprobanteId y TalonarioId habilitados para usar en tfactura_ajuste_stock (solo lectura: consulta ObtenerTipoComprobanteAjusteStock y ObtenerTalonarioAjusteStock). Si se omite tipo_comprobante_id, consulta los talonarios de todos los tipos disponibles.",
      inputSchema: {
        tipo_comprobante_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("TipoComprobanteId específico para consultar sus talonarios."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ tipo_comprobante_id }) =>
      ejecutarSeguro(async () => {
        const tiposResp = await postTfactura(
          "ObtenerTipoComprobanteAjusteStock",
          {}
        );
        const tipos = Array.isArray(tiposResp.Data) ? tiposResp.Data : [];
        const talonariosPorTipo: Record<string, unknown> = {};

        if (tipo_comprobante_id !== undefined && tipo_comprobante_id !== null) {
          talonariosPorTipo[String(tipo_comprobante_id)] = await postTfactura(
            "ObtenerTalonarioAjusteStock",
            { TipoComprobanteId: tipo_comprobante_id }
          );
        } else {
          const ids = tipos
            .map((t) =>
              t && typeof t === "object" && !Array.isArray(t)
                ? (t as Record<string, unknown>).Id
                : null
            )
            .filter((id): id is number => typeof id === "number");

          await Promise.all(
            ids.map(async (tid) => {
              talonariosPorTipo[String(tid)] = await postTfactura(
                "ObtenerTalonarioAjusteStock",
                { TipoComprobanteId: tid }
              );
            })
          );
        }

        return {
          tipos_comprobante: tiposResp,
          talonarios_por_tipo: talonariosPorTipo,
        };
      })
  );

  // ==========================================================================
  // TOOLS DE SOLO LECTURA - COMPROBANTES, COMPRAS, VENTAS Y TESORERÍA (16)
  // ==========================================================================

  server.registerTool(
    "tfactura_listar_compras",
    {
      description:
        "Consulta movimientos de compra en Tango Factura Online (solo lectura). Filtros oficiales (ListarMovimientosCompras): ProveedorID (int), MonedaID (int), FechaDesde (yyyy-MM-dd o dd/MM/yyyy), FechaHasta, MovimientoID (int), Tope (int, por defecto 10; subir ej. a 100/200 para períodos completos), IncluirComprobantesRelacionados (bool).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarMovimientosCompras", filtros))
  );

  server.registerTool(
    "tfactura_listar_ventas",
    {
      description:
        "Consulta movimientos de venta/facturación en Tango Factura Online (solo lectura). Filtros oficiales (ListarMovimientos): Desde (date), Hasta (date), Tope (int). Normaliza automáticamente FechaDesde/FechaHasta a Desde/Hasta si se envían así.",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => {
        const datos: Record<string, unknown> = { ...(filtros ?? {}) };
        if ("FechaDesde" in datos && !("Desde" in datos)) {
          datos.Desde = datos.FechaDesde;
          delete datos.FechaDesde;
        }
        if ("FechaHasta" in datos && !("Hasta" in datos)) {
          datos.Hasta = datos.FechaHasta;
          delete datos.FechaHasta;
        }
        return postTfactura("ListarMovimientos", datos);
      })
  );

  // Corrección de contrato #5: MovimientoId + NroFactura (int extraído) + CAICAE opcional
  server.registerTool(
    "tfactura_obtener_movimiento",
    {
      description:
        "Obtiene información detallada de un comprobante por MovimientoId, NroFactura (entero o string tipo '00005-00030922') o CAICAE (solo lectura). Con movimiento_id llama a ObtenerInfoMovimiento (devuelve UrlPDF, Cuotas, Renglones e Impuestos); con nro_factura o caicae llama a ObtenerInfoMovimientosPorNroFactura.",
      inputSchema: {
        movimiento_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("MovimientoId del comprobante."),
        nro_factura: z
          .union([z.string(), z.number().int()])
          .nullable()
          .optional()
          .describe(
            "Número de factura (entero o string ej. '00005-00030922'; se toman los dígitos finales como NroFactura entero)."
          ),
        caicae: z
          .string()
          .nullable()
          .optional()
          .describe("Código CAE o CAI opcional (CAICAE)."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ movimiento_id, nro_factura, caicae }) =>
      ejecutarSeguro(async () => {
        if (movimiento_id !== undefined && movimiento_id !== null) {
          return postTfactura("ObtenerInfoMovimiento", {
            MovimientoId: movimiento_id,
          });
        }
        if (
          (nro_factura !== undefined && nro_factura !== null) ||
          (caicae && caicae.trim().length > 0)
        ) {
          const payload: Record<string, unknown> = {};
          if (nro_factura !== undefined && nro_factura !== null) {
            if (typeof nro_factura === "number") {
              payload.NroFactura = nro_factura;
            } else {
              const parteNum = nro_factura.trim().split("-").pop() ?? "";
              const soloDigitos = parteNum.replace(/\D/g, "");
              if (!soloDigitos) {
                return {
                  error: `nro_factura '${nro_factura}' no contiene dígitos válidos.`,
                };
              }
              payload.NroFactura = Number.parseInt(soloDigitos, 10);
            }
          }
          if (caicae && caicae.trim().length > 0) {
            payload.CAICAE = caicae.trim();
          }
          return postTfactura("ObtenerInfoMovimientosPorNroFactura", payload);
        }
        return {
          error:
            "Indicá movimiento_id, nro_factura o caicae para consultar.",
        };
      })
  );

  // Nueva tool #4: VistaPreviaMovimiento
  server.registerTool(
    "tfactura_vista_previa_movimiento",
    {
      description:
        "Obtiene la vista previa y cálculo de importes de un comprobante de venta sin grabarlo (solo lectura). Usa el mismo esquema Facturacion que CrearFactura (consultar tfactura_consultar_documentacion('VistaPreviaMovimiento')).",
      inputSchema: {
        datos_factura: jsonObjectSchema.describe(
          "Payload en esquema Facturacion para calcular vista previa sin grabar."
        ),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ datos_factura }) =>
      ejecutarSeguro(() => postTfactura("VistaPreviaMovimiento", datos_factura))
  );

  server.registerTool(
    "tfactura_listar_vencimientos_hoy",
    {
      description:
        "Consulta los comprobantes que vencen en el día de hoy (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() =>
        postTfactura("ListarMovimientosQueVencenHoy", filtros)
      )
  );

  server.registerTool(
    "tfactura_total_facturacion",
    {
      description:
        "Consulta el total de facturación acumulada según contrato de TotalFacturacionMovimientos (solo lectura). Consultar tfactura_consultar_documentacion('TotalFacturacionMovimientos') para el formato exacto.",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("TotalFacturacionMovimientos", filtros))
  );

  server.registerTool(
    "tfactura_obtener_saldos_cliente",
    {
      description:
        "Consulta los saldos de cuenta corriente de un cliente (solo lectura). Campos habituales (ClienteModel): ClienteId, ClienteCodigo, ClienteNumeroDocumento, ClienteNombre.",
      inputSchema: {
        filtros: jsonObjectSchema.describe(
          "Parámetros ClienteModel para ObtenerSaldosCliente."
        ),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ObtenerSaldosCliente", filtros))
  );

  server.registerTool(
    "tfactura_listar_comprobantes_a_cobrar",
    {
      description:
        "Consulta comprobantes de venta pendientes de cobro para obtener CuotaMovimientoID (solo lectura). Filtros oficiales: ClienteID (int), MonedaID (int), MovimientoID (int), FechaDesde (date), FechaHasta (date), Tope (int).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarComprobantesACobrar", filtros))
  );

  server.registerTool(
    "tfactura_listar_comprobantes_a_pagar",
    {
      description:
        "Consulta comprobantes de compra pendientes de pago para obtener CuotaMovimientoID (solo lectura). Filtros oficiales: ProveedorID (int), MonedaID (int), FechaDesde (date), FechaHasta (date), MovimientoID (int), Tope (int), IncluirComprobantesRelacionados (bool).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarComprobantesAPagar", filtros))
  );

  server.registerTool(
    "tfactura_listar_pagos_emitidos",
    {
      description:
        "Consulta los pagos emitidos a proveedores (solo lectura). Filtros oficiales: CantidadRegistros (int), FechaDesde (string), FechaHasta (string).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarPagosEmitidos", filtros))
  );

  server.registerTool(
    "tfactura_obtener_info_pago",
    {
      description:
        "Obtiene el detalle completo de un pago emitido por su PagoID (solo lectura).",
      inputSchema: {
        pago_id: z.number().int().describe("ID del pago emitido (PagoID)."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ pago_id }) =>
      ejecutarSeguro(() => postTfactura("ObtenerInfoPago", { PagoID: pago_id }))
  );

  server.registerTool(
    "tfactura_listar_presupuestos",
    {
      description:
        "Consulta el listado de presupuestos emitidos (solo lectura). Filtros oficiales: CantidadRegistros (int), FechaDesde (string), FechaHasta (string).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarPresupuestos", filtros))
  );

  server.registerTool(
    "tfactura_obtener_info_presupuesto",
    {
      description:
        "Obtiene el detalle completo de un presupuesto por su PresupuestoID (solo lectura).",
      inputSchema: {
        presupuesto_id: z
          .number()
          .int()
          .describe("ID del presupuesto (PresupuestoID)."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ presupuesto_id }) =>
      ejecutarSeguro(() =>
        postTfactura("ObtenerInfoPresupuesto", {
          PresupuestoID: presupuesto_id,
        })
      )
  );

  server.registerTool(
    "tfactura_listar_remitos",
    {
      description:
        "Consulta el listado de remitos de 'ventas' o de 'compras' (solo lectura). Filtros oficiales: CantidadRegistros (int), FechaDesde (string), FechaHasta (string).",
      inputSchema: {
        tipo: z.enum(["ventas", "compras"]).optional().default("ventas"),
        filtros: optionalFiltersSchema,
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ tipo, filtros }) => {
      const endpoint =
        tipo === "ventas" ? "ListarRemitosVentas" : "ListarRemitosCompras";
      return ejecutarSeguro(() => postTfactura(endpoint, filtros));
    }
  );

  // Nueva tool #5: comprobantes pendientes de remitir o remitos habilitados para devolución
  server.registerTool(
    "tfactura_listar_pendientes_remito",
    {
      description:
        "Consulta comprobantes pendientes de remitir (ClienteID, MovimientoID) o remitos habilitados para devolución (ClienteID, DepositoID, RemitoID), útiles antes de llamar a tfactura_crear_remito_venta (solo lectura).",
      inputSchema: {
        tipo: z
          .enum(["pendientes_remitir", "habilitados_devolucion"])
          .optional()
          .default("pendientes_remitir"),
        filtros: optionalFiltersSchema,
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ tipo, filtros }) => {
      const endpoint =
        tipo === "pendientes_remitir"
          ? "ListarComprobantesPendientesDeRemitir"
          : "ListarRemitosHabilitadosParaDevolucion";
      return ejecutarSeguro(() => postTfactura(endpoint, filtros));
    }
  );

  server.registerTool(
    "tfactura_obtener_info_remito",
    {
      description:
        "Obtiene el detalle de un remito por su RemitoID (solo lectura).",
      inputSchema: {
        remito_id: z.number().int().describe("ID del remito (RemitoID)."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ remito_id }) =>
      ejecutarSeguro(() =>
        postTfactura("ObtenerInfoRemito", { RemitoID: remito_id })
      )
  );

  // ==========================================================================
  // TOOLS DE SOLO LECTURA - STOCK Y PRECIOS (2)
  // ==========================================================================

  // Corrección de contrato #1: usa ProductoID (aceptando producto_id y concepto_id como alias)
  server.registerTool(
    "tfactura_consultar_stock",
    {
      description:
        "Consulta el stock actual por producto, por depósito, o por ambos (solo lectura). Contrato oficial: usa ProductoID y/o DepositoID (se acepta concepto_id como alias compatible de producto_id). Indicá al menos producto_id/concepto_id o deposito_id.",
      inputSchema: {
        producto_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("ProductoID del artículo."),
        concepto_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("Alias compatible de producto_id."),
        deposito_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("DepositoID del depósito."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ producto_id, concepto_id, deposito_id }) =>
      ejecutarSeguro(async () => {
        const pid =
          producto_id !== undefined && producto_id !== null
            ? producto_id
            : concepto_id;
        const tieneProducto = pid !== undefined && pid !== null;
        const tieneDeposito = deposito_id !== undefined && deposito_id !== null;

        if (tieneProducto && tieneDeposito) {
          return postTfactura("GetStockPorDepositoConcepto", {
            DepositoID: deposito_id,
            ProductoID: pid,
          });
        }
        if (tieneProducto) {
          return postTfactura("GetStockPorConcepto", { ProductoID: pid });
        }
        if (tieneDeposito) {
          return postTfactura("GetStockPorDeposito", {
            DepositoID: deposito_id,
          });
        }
        return {
          error:
            "Indicá al menos producto_id/concepto_id o deposito_id para consultar stock.",
        };
      })
  );

  // Corrección de contrato #2: usa ProductoID + moneda_id opcional
  server.registerTool(
    "tfactura_consultar_precios",
    {
      description:
        "Consulta precios por producto, por lista de precios, o puntual en una lista (solo lectura). Contrato oficial: usa ProductoID, ListaPrecioID y MonedaID opcional (se acepta concepto_id como alias compatible de producto_id).",
      inputSchema: {
        producto_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("ProductoID del artículo."),
        concepto_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("Alias compatible de producto_id."),
        lista_precio_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("ListaPrecioID de la lista de precios."),
        moneda_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("MonedaID opcional para filtrar precios."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ producto_id, concepto_id, lista_precio_id, moneda_id }) =>
      ejecutarSeguro(async () => {
        const pid =
          producto_id !== undefined && producto_id !== null
            ? producto_id
            : concepto_id;
        const tieneProducto = pid !== undefined && pid !== null;
        const tieneLista =
          lista_precio_id !== undefined && lista_precio_id !== null;
        const extra =
          moneda_id !== undefined && moneda_id !== null
            ? { MonedaID: moneda_id }
            : {};

        if (tieneProducto && tieneLista) {
          return postTfactura("GetPrecioPorListaConcepto", {
            ListaPrecioID: lista_precio_id,
            ProductoID: pid,
            ...extra,
          });
        }
        if (tieneProducto) {
          return postTfactura("GetPreciosPorConcepto", {
            ProductoID: pid,
            ...extra,
          });
        }
        if (tieneLista) {
          return postTfactura("GetPreciosPorLista", {
            ListaPrecioID: lista_precio_id,
            ...extra,
          });
        }
        return {
          error:
            "Indicá al menos producto_id/concepto_id o lista_precio_id para consultar precios.",
        };
      })
  );

  // ==========================================================================
  // TOOLS DE ESCRITURA (14) — TODAS CON VALIDACIÓN PREVIA Y confirmado=true
  // ==========================================================================

  server.registerTool(
    "tfactura_crear_compra",
    {
      description:
        "Crea una compra en Tango Factura Online (POST Services/Facturacion/CrearCompra). " +
        "Catálogos previos: tfactura_listar_proveedores, tfactura_listar_tipos_comprobantes('compras'), tfactura_listar_formas_de_pago, tfactura_listar_medios_de_pago, tfactura_listar_monedas, tfactura_listar_alicuotas. " +
        "Campos clave (CompraModel): ProveedorID (0=crear nuevo con RazonSocial+PerfilImpositivoID), TipoMovimientoID, NumeradorID (determina letra), FormaPagoID, Fecha (yyyy-MM-dd), FechaContable, PuntoVentaCodigo ('00001'), NumeroComprobante (int), CAE, EsElectronico, MonedaID, MonedaCotizacion (1.0 para Pesos), Observaciones, Subtotal, TotalIVA, TotalNoGravado, TotalExento, TotalOtrosImpuestos, TotalImporte, Renglones (opc), Vencimientos (opc), OtrosImpuestos ([{ImpuestoID, AlicuotaImpuestoID, Alicuota, BaseImponible, Importe}], obligatorio sin Renglones si TotalIVA o TotalOtrosImpuestos > 0), MediosDePago ([{CuentaID, Importe, Descripcion}]). " +
        "Usá tfactura_consultar_documentacion('CrearCompra') para ver el JSON completo. IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_compra: jsonObjectSchema.describe(
          "Payload de CompraModel para CrearCompra."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_compra, confirmado }) => {
      const { datos, errores } = normalizarYValidarCompra(datos_compra);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion("CrearCompra", errores, datos, "CrearCompra")
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearCompra", datos));
      }
      return ejecutarSeguro(() => postTfactura("CrearCompra", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_factura",
    {
      description:
        "Crea una factura de venta en Tango Factura Online (POST Services/Facturacion/CrearFactura). " +
        "Catálogos previos: tfactura_listar_clientes, tfactura_listar_productos, tfactura_listar_depositos, tfactura_listar_catalogos_impositivos('perfiles_facturacion'). " +
        "Campos clave (Facturacion): Letra ('A'|'B'|'C'|'M'), ClienteCodigo (máx 10), ClienteNombre, ClienteDireccion (obligatoria en A o >$1000), ClienteTipoDocumento (1=DNI,2=CUIT,3=CI,4=LE,5=LC,6=CUIL), ClienteNumeroDocumento, ClienteEmail, CategoriaImpositivaCodigo ('RI'|'MT'|'EX'|'CF'|'CE'), Observacion, FechaComprobante, PerfilComprobanteID (opc), DepositoID (opc), DescuentoTotal (opc), DetallesMovimiento ([{ProductoCodigo, ProductoNombre, Cantidad, Precio, DepositoID, Bonificacion, DetalleAlicuotas}]). " +
        "Usá tfactura_consultar_documentacion('CrearFactura') para ver el JSON completo. IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_factura: jsonObjectSchema.describe(
          "Payload Facturacion para CrearFactura."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_factura, confirmado }) => {
      const { datos, errores } = normalizarYValidarFactura(datos_factura);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearFactura",
            errores,
            datos,
            "CrearFactura"
          )
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearFactura", datos));
      }
      return ejecutarSeguro(() => postTfactura("CrearFactura", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_credito_debito",
    {
      description:
        "Emite una Nota de Crédito o Nota de Débito de VENTA en Tango Factura Online: " +
        "'credito' (CrearCredito: anula/acredita por MovimientoId/NroFactura/CAICAE), " +
        "'credito_por_importe' (CrearCreditoPorImporte: requiere MovimientoId e Importe >0), " +
        "'credito_a_cuenta' (CrearCreditoACuenta: NC sin factura asociada en esquema Facturacion), " +
        "'debito_por_importe' (CrearDebitoPorImporte: requiere MovimientoId e Importe >0). " +
        "Usá tfactura_consultar_documentacion('tfactura_crear_credito_debito') para ver ejemplos exactos. IMPORTANTE: No enviar con confirmado=true sin aprobación explícita.",
      inputSchema: {
        tipo: z.enum([
          "credito",
          "credito_por_importe",
          "credito_a_cuenta",
          "debito_por_importe",
        ]),
        datos_comprobante: jsonObjectSchema.describe(
          "Payload del comprobante de crédito o débito."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ tipo, datos_comprobante, confirmado }) => {
      const mapaEndpoints = {
        credito: "CrearCredito",
        credito_por_importe: "CrearCreditoPorImporte",
        credito_a_cuenta: "CrearCreditoACuenta",
        debito_por_importe: "CrearDebitoPorImporte",
      } as const;
      const accion = mapaEndpoints[tipo];
      const { datos, errores } = normalizarYValidarCreditoDebito(
        tipo,
        datos_comprobante
      );
      if (errores.length > 0) {
        return okJson(respuestaErrorValidacion(accion, errores, datos, accion));
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion(accion, datos));
      }
      return ejecutarSeguro(() => postTfactura(accion, datos));
    }
  );

  server.registerTool(
    "tfactura_crear_recibo_cobranza",
    {
      description:
        "Crea un recibo de cobranza en Tango Factura Online (POST Services/Facturacion/CrearReciboCobranza). " +
        "Catálogos previos: tfactura_listar_clientes, tfactura_listar_tipos_comprobantes('cobranzas'), tfactura_listar_medios_de_pago, tfactura_listar_comprobantes_a_cobrar, tfactura_listar_monedas. " +
        "Campos clave (ReciboCobranzaModel): ClienteID, TipoMovimientoID, NumeradorID, Fecha (yyyy-MM-dd), MonedaID, MonedaCotizacion, Observaciones, MediosDePago ([{CuentaID, Importe, Descripcion}]), ComprobantesACobrar ([{CuotaMovimientoID, ImporteACobrar}], omitir para recibo a cuenta). " +
        "IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_recibo: jsonObjectSchema.describe(
          "Payload ReciboCobranzaModel para CrearReciboCobranza."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_recibo, confirmado }) => {
      const { datos, errores } = normalizarYValidarReciboCobranza(datos_recibo);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearReciboCobranza",
            errores,
            datos,
            "CrearReciboCobranza"
          )
        );
      }
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearReciboCobranza", datos)
        );
      }
      return ejecutarSeguro(() => postTfactura("CrearReciboCobranza", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_pago",
    {
      description:
        "Crea un pago a proveedor en Tango Factura Online (POST Services/Facturacion/CrearPago). " +
        "Catálogos previos: tfactura_listar_proveedores, tfactura_listar_tipos_comprobantes('pagos'), tfactura_listar_medios_de_pago, tfactura_listar_comprobantes_a_pagar, tfactura_listar_monedas, tfactura_listar_catalogos_impositivos('chequeras'). " +
        "Campos clave (PagoModel): ProveedorID, TipoMovimientoID, NumeradorID, Fecha (yyyy-MM-dd), MonedaID, MonedaCotizacion, Observaciones, MediosDePago ([{CuentaID, Importe, Descripcion, ChequesPropio?, NumeroRetencion?, BaseImponibleRetencion?, PorcentajeAlicuota?}]), ComprobantesAPagar ([{CuotaMovimientoID, ImporteAPagar}], omitir para pago a cuenta). " +
        "IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_pago: jsonObjectSchema.describe("Payload PagoModel para CrearPago."),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_pago, confirmado }) => {
      const { datos, errores } = normalizarYValidarPago(datos_pago);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion("CrearPago", errores, datos, "CrearPago")
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearPago", datos));
      }
      return ejecutarSeguro(() => postTfactura("CrearPago", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_presupuesto",
    {
      description:
        "Crea un presupuesto de venta en Tango Factura Online (POST Services/Facturacion/CrearPresupuesto). " +
        "Catálogos previos: tfactura_listar_clientes, tfactura_listar_productos, tfactura_listar_tipos_comprobantes('presupuestos'), tfactura_listar_catalogos_impositivos('vendedores'). " +
        "Campos clave (Presupuesto): ClienteCodigo, ClienteNombre, ClienteDireccion, ClienteTipoDocumento, ClienteNumeroDocumento, ClienteEmail, CategoriaImpositivaCodigo ('RI'|'MT'|'EX'|'CF'), DetallesMovimiento ([{ProductoCodigo, ProductoNombre, Cantidad, Precio, DepositoID, Bonificacion}]), FechaComprobante, FechaVencimiento, Observacion, MonedaID, FormaPagoID, TipoMovimientoID, NumeradorID, VendedorUsuarioSistemaID. " +
        "IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_presupuesto: jsonObjectSchema.describe(
          "Payload Presupuesto para CrearPresupuesto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_presupuesto, confirmado }) => {
      const { datos, errores } =
        normalizarYValidarPresupuesto(datos_presupuesto);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearPresupuesto",
            errores,
            datos,
            "CrearPresupuesto"
          )
        );
      }
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearPresupuesto", datos)
        );
      }
      return ejecutarSeguro(() => postTfactura("CrearPresupuesto", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_remito_venta",
    {
      description:
        "Crea un remito de venta o de devolución en Tango Factura Online (POST Services/Facturacion/CrearRemitoVenta). " +
        "Catálogos previos: tfactura_listar_clientes, tfactura_listar_tipos_comprobantes('remitos_venta'), tfactura_listar_catalogos_impositivos('vendedores' y 'perfiles_impositivos'), tfactura_listar_conceptos, tfactura_listar_depositos, tfactura_listar_pendientes_remito. " +
        "Campos clave (RemitoVentaModel): ClienteID (0=ocasional con RazonSocial), TipoMovimientoID, NumeradorID, Fecha, VendedorUsuarioSistemaID, PerfilImpositivoID, DepositoID, TransporteID, Referencia, Observaciones, EsValorizado, EsDevolucion, MonedaID (req. si EsValorizado=true), Cotizacion, Renglones / Comprobantes / RemitosADevolucion. " +
        "IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_remito: jsonObjectSchema.describe(
          "Payload RemitoVentaModel para CrearRemitoVenta."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_remito, confirmado }) => {
      const { datos, errores } = normalizarYValidarRemitoVenta(datos_remito);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearRemitoVenta",
            errores,
            datos,
            "CrearRemitoVenta"
          )
        );
      }
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearRemitoVenta", datos)
        );
      }
      return ejecutarSeguro(() => postTfactura("CrearRemitoVenta", datos));
    }
  );

  // Corrección de contrato #6: envía MovimientoId (no MovimientoID) + destructiveHint: true
  server.registerTool(
    "tfactura_autorizar_movimiento",
    {
      description:
        "Autoriza ante AFIP/ARCA un movimiento electrónico pendiente (POST Services/Facturacion/AutorizarMovimiento). ATENCIÓN: Operación fiscal irreversible (solicita CAE a AFIP/ARCA). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        movimiento_id: z
          .number()
          .int()
          .describe("MovimientoId del comprobante a autorizar ante AFIP/ARCA."),
        confirmado: confirmadoSchema,
      },
      annotations: DESTRUCTIVE_WRITE_ANNOTATIONS,
    },
    async ({ movimiento_id, confirmado }) => {
      const payload = { MovimientoId: movimiento_id };
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("AutorizarMovimiento", payload)
        );
      }
      return ejecutarSeguro(() => postTfactura("AutorizarMovimiento", payload));
    }
  );

  server.registerTool(
    "tfactura_enviar_comprobante_electronico",
    {
      description:
        "Envía un comprobante electrónico por correo electrónico (EnviarComprobanteElectronico). Campos requeridos (EnviarMovimientoModel): MovimientoId (int) y ClienteEmail (string). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        datos_envio: jsonObjectSchema.describe(
          "Payload EnviarMovimientoModel para EnviarComprobanteElectronico."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_envio, confirmado }) => {
      const { datos, errores } = normalizarYValidarEnvio(datos_envio);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "EnviarComprobanteElectronico",
            errores,
            datos,
            "EnviarComprobanteElectronico"
          )
        );
      }
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("EnviarComprobanteElectronico", datos)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("EnviarComprobanteElectronico", datos)
      );
    }
  );

  server.registerTool(
    "tfactura_crear_cliente",
    {
      description:
        "Da de alta un nuevo cliente/proveedor en Tango Factura Online (CrearCliente). Campos clave (ClienteModel): ClienteNombre, ClientePerfil (1=Cliente, 2=Proveedor, 3=Ambos), ClienteCodigo, ClienteTipoDocumento (1=DNI, 2=CUIT, 3=CI, 4=LE, 5=LC, 6=CUIL), ClienteNumeroDocumento, CategoriaImpositiva ('RI'|'MT'|'EX'|'CF'), ClienteDireccion (objeto), ClienteEmail (lista), CrearAunRepetido. IMPORTANTE: Verificar duplicados antes y no enviar con confirmado=true sin aprobación.",
      inputSchema: {
        datos_cliente: jsonObjectSchema.describe(
          "Payload ClienteModel para CrearCliente."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_cliente, confirmado }) => {
      const { datos, errores } = validarCliente(datos_cliente, false);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearCliente",
            errores,
            datos,
            "CrearCliente"
          )
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearCliente", datos));
      }
      return ejecutarSeguro(() => postTfactura("CrearCliente", datos));
    }
  );

  server.registerTool(
    "tfactura_modificar_cliente",
    {
      description:
        "Modifica los datos de un cliente existente en Tango Factura Online (ModificarCliente). Requiere ClienteId y ClienteNombre (esquema ClienteModel). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita.",
      inputSchema: {
        datos_cliente: jsonObjectSchema.describe(
          "Payload ClienteModel para ModificarCliente."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_cliente, confirmado }) => {
      const { datos, errores } = validarCliente(datos_cliente, true);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "ModificarCliente",
            errores,
            datos,
            "ModificarCliente"
          )
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("ModificarCliente", datos));
      }
      return ejecutarSeguro(() => postTfactura("ModificarCliente", datos));
    }
  );

  server.registerTool(
    "tfactura_crear_producto",
    {
      description:
        "Da de alta un nuevo producto o servicio en Tango Factura Online (CrearProducto). Campos clave (ProductoModel): ProductoCodigo, ProductoNombre, ProductoDescripcion, ProductoPrecioFinal, ProductoPrecioFinalCompra, ProductoTipo (1=Producto, 2=Servicio, 3=Ambos), ProductoPerfil (1=Venta, 2=Compra, 3=Ambos), ProductoManejaStock (bool, default true), ProductoStockInicial (decimal), AlicuotaIVA (0|2.5|5|10.5|21|27). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita.",
      inputSchema: {
        datos_producto: jsonObjectSchema.describe(
          "Payload ProductoModel para CrearProducto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_producto, confirmado }) => {
      const { datos, errores } = validarProducto(datos_producto, false);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "CrearProducto",
            errores,
            datos,
            "CrearProducto"
          )
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearProducto", datos));
      }
      return ejecutarSeguro(() => postTfactura("CrearProducto", datos));
    }
  );

  server.registerTool(
    "tfactura_modificar_producto",
    {
      description:
        "Modifica un producto o servicio existente en Tango Factura Online (ModificarProducto). Requiere ProductoId (o ProductoCodigo) y ProductoNombre (esquema ProductoModel). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita.",
      inputSchema: {
        datos_producto: jsonObjectSchema.describe(
          "Payload ProductoModel para ModificarProducto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_producto, confirmado }) => {
      const { datos, errores } = validarProducto(datos_producto, true);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "ModificarProducto",
            errores,
            datos,
            "ModificarProducto"
          )
        );
      }
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("ModificarProducto", datos)
        );
      }
      return ejecutarSeguro(() => postTfactura("ModificarProducto", datos));
    }
  );

  server.registerTool(
    "tfactura_ajuste_stock",
    {
      description:
        "Registra un ajuste de stock en Tango Factura Online (POST Services/Facturacion/AjusteStock). Catálogos previos: tfactura_obtener_config_ajuste_stock (para TipoComprobanteId y TalonarioId) y tfactura_consultar_stock(deposito_id=...) (para obtener CodigoDeposito ej. 'DEP1'). Campos requeridos (AjustarStockApiModel): TipoComprobanteId (int), TalonarioId (int), Ajustes ([{CodigoDeposito, NombreDeposito, CodigoProducto, DescripcionProducto, Cantidad, TipoAjuste: 'entrada'|'e'|'salida'|'s'|'inventario'|'i'}]). IMPORTANTE: No enviar con confirmado=true sin aprobación explícita.",
      inputSchema: {
        datos_ajuste: jsonObjectSchema.describe(
          "Payload AjustarStockApiModel para AjusteStock."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_ajuste, confirmado }) => {
      const { datos, errores } = normalizarYValidarAjusteStock(datos_ajuste);
      if (errores.length > 0) {
        return okJson(
          respuestaErrorValidacion(
            "AjusteStock",
            errores,
            datos,
            "AjusteStock"
          )
        );
      }
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("AjusteStock", datos));
      }
      return ejecutarSeguro(() => postTfactura("AjusteStock", datos));
    }
  );

  return server;
}
