import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { postTfactura } from "@/lib/tfactura/client";
import { TFACTURA_MCP_INSTRUCTIONS } from "@/lib/tfactura/instructions";
import {
  normalizarYValidarCompra,
  respuestaRequiereConfirmacion,
} from "@/lib/tfactura/validators";

// Registro completo de las 46 tools de Tango Factura Online (32 de lectura + 14 de escritura)
// fieles al servidor de referencia mcp_tfactura.py.

// Lista oficial de nombres de tools (útil para auditoría y pruebas automatizadas)
export const TFACTURA_TOOL_NAMES = [
  // 32 tools de solo lectura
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
  // 14 tools de escritura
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
  .describe("Filtros opcionales en formato JSON según el endpoint de Tango Factura.");
const confirmadoSchema = z
  .boolean()
  .optional()
  .default(false)
  .describe(
    "Debe ser false en el primer intento para previsualizar el resumen. Usar true SOLO tras confirmación explícita del usuario."
  );

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const WRITE_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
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

// Crea una instancia nueva y stateless del servidor MCP con las 46 tools registradas
export function createTangoFacturaMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: "TangoFacturaMCP",
      version: "1.0.0",
    },
    {
      instructions: TFACTURA_MCP_INSTRUCTIONS,
    }
  );

  // ==========================================================================
  // TOOLS DE SOLO LECTURA - CATÁLOGOS, CONFIGURACIÓN Y PADRÓN (16)
  // ==========================================================================

  server.registerTool(
    "tfactura_listar_productos",
    {
      description:
        "Consulta el listado de productos en Tango Factura Online (solo lectura).",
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
        "Consulta el listado de conceptos/ítems (para obtener ConceptoID y verificar ConceptoControlaStock en compras y ventas).",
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
        "Consulta el listado de clientes en Tango Factura Online para obtener ClienteID y prevenir duplicados (solo lectura).",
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
        "Consulta el listado de proveedores para obtener ProveedorID y datos fiscales evitando duplicados (solo lectura).",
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
        "Consulta las formas de pago disponibles (Contado, Cuenta corriente, Contado mostrador, etc.) y si tienen EsContadoMostrador.",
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
        "Consulta los medios de pago y cuentas de Tesorería (Efectivo/Caja, Banco, etc.) para obtener CuentaID.",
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
        "Consulta las monedas configuradas en la cuenta (Pesos, Dólares, etc.) para obtener MonedaID.",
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

  server.registerTool(
    "tfactura_listar_impuestos",
    {
      description:
        "Consulta los impuestos configurados en la empresa (para obtener ImpuestoID).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarImpuestos", filtros))
  );

  server.registerTool(
    "tfactura_listar_alicuotas",
    {
      description:
        "Consulta las alícuotas de IVA e impuestos disponibles (para obtener AlicuotaImpuestoID).",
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
        "Consulta los tipos de comprobante y talonarios (TipoMovimientoID y NumeradorID) según categoría: 'compras', 'cobranzas', 'pagos', 'presupuestos' o 'remitos_venta'.",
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

  server.registerTool(
    "tfactura_obtener_datos_contribuyente",
    {
      description:
        "Consulta los datos fiscales de un contribuyente en el padrón de AFIP/ARCA por CUIT (solo lectura).",
      inputSchema: {
        cuit: z.string().min(1).describe("CUIT del contribuyente a consultar."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ cuit }) =>
      ejecutarSeguro(() =>
        postTfactura("ObtenerDatosContribuyente", { CUIT: cuit })
      )
  );

  // ==========================================================================
  // TOOLS DE SOLO LECTURA - COMPROBANTES, COMPRAS, VENTAS Y TESORERÍA (14)
  // ==========================================================================

  server.registerTool(
    "tfactura_listar_compras",
    {
      description:
        "Consulta movimientos de compra en Tango Factura Online (solo lectura). Útil también para verificar duplicados antes de cargar facturas.",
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
        "Consulta movimientos de venta/facturación en Tango Factura Online (solo lectura).",
      inputSchema: { filtros: optionalFiltersSchema },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ filtros }) =>
      ejecutarSeguro(() => postTfactura("ListarMovimientos", filtros))
  );

  server.registerTool(
    "tfactura_obtener_movimiento",
    {
      description:
        "Obtiene información detallada de un comprobante por ID o número de factura (incluye UrlPDF e Impuestos registrados, solo lectura).",
      inputSchema: {
        movimiento_id: z
          .number()
          .int()
          .nullable()
          .optional()
          .describe("ID del movimiento/comprobante."),
        nro_factura: z
          .string()
          .nullable()
          .optional()
          .describe("Número de factura a buscar."),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ movimiento_id, nro_factura }) =>
      ejecutarSeguro(async () => {
        if (movimiento_id !== undefined && movimiento_id !== null) {
          return postTfactura("ObtenerInfoMovimiento", {
            MovimientoID: movimiento_id,
          });
        }
        if (nro_factura) {
          return postTfactura("ObtenerInfoMovimientosPorNroFactura", {
            NumeroFactura: nro_factura,
          });
        }
        return {
          error: "Indicá movimiento_id o nro_factura para consultar.",
        };
      })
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
        "Consulta el total de facturación acumulada según filtros de fecha/período (solo lectura).",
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
        "Consulta los saldos de cuenta corriente de un cliente (solo lectura).",
      inputSchema: {
        filtros: jsonObjectSchema.describe(
          "Parámetros de filtro para ObtenerSaldosCliente (ej. ClienteID)."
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
        "Consulta comprobantes de venta pendientes de cobro (incluye CuotaMovimientoID para imputar cobranzas, solo lectura).",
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
        "Consulta comprobantes de compra pendientes de pago (incluye CuotaMovimientoID para imputar pagos, solo lectura).",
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
        "Consulta los pagos emitidos a proveedores (solo lectura).",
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
        "Obtiene el detalle completo de un pago emitido por su ID (solo lectura).",
      inputSchema: {
        pago_id: z.number().int().describe("ID del pago emitido."),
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
        "Consulta el listado de presupuestos emitidos (solo lectura).",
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
        "Obtiene el detalle completo de un presupuesto por su ID (solo lectura).",
      inputSchema: {
        presupuesto_id: z.number().int().describe("ID del presupuesto."),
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
        "Consulta el listado de remitos de 'ventas' o de 'compras' (solo lectura).",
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

  server.registerTool(
    "tfactura_obtener_info_remito",
    {
      description:
        "Obtiene el detalle de un remito por su ID (solo lectura).",
      inputSchema: {
        remito_id: z.number().int().describe("ID del remito."),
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

  server.registerTool(
    "tfactura_consultar_stock",
    {
      description:
        "Consulta el stock actual por concepto, por depósito, o por ambos (solo lectura). Indicá al menos concepto_id o deposito_id.",
      inputSchema: {
        concepto_id: z.number().int().nullable().optional(),
        deposito_id: z.number().int().nullable().optional(),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ concepto_id, deposito_id }) =>
      ejecutarSeguro(async () => {
        const tieneConcepto = concepto_id !== undefined && concepto_id !== null;
        const tieneDeposito = deposito_id !== undefined && deposito_id !== null;

        if (tieneConcepto && tieneDeposito) {
          return postTfactura("GetStockPorDepositoConcepto", {
            DepositoID: deposito_id,
            ConceptoID: concepto_id,
          });
        }
        if (tieneConcepto) {
          return postTfactura("GetStockPorConcepto", {
            ConceptoID: concepto_id,
          });
        }
        if (tieneDeposito) {
          return postTfactura("GetStockPorDeposito", {
            DepositoID: deposito_id,
          });
        }
        return {
          error:
            "Indicá al menos concepto_id o deposito_id para consultar stock.",
        };
      })
  );

  server.registerTool(
    "tfactura_consultar_precios",
    {
      description:
        "Consulta precios por concepto, por lista de precios, o el precio puntual de un concepto en una lista (solo lectura). Indicá al menos concepto_id o lista_precio_id.",
      inputSchema: {
        concepto_id: z.number().int().nullable().optional(),
        lista_precio_id: z.number().int().nullable().optional(),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ concepto_id, lista_precio_id }) =>
      ejecutarSeguro(async () => {
        const tieneConcepto = concepto_id !== undefined && concepto_id !== null;
        const tieneLista =
          lista_precio_id !== undefined && lista_precio_id !== null;

        if (tieneConcepto && tieneLista) {
          return postTfactura("GetPrecioPorListaConcepto", {
            ListaPrecioID: lista_precio_id,
            ConceptoID: concepto_id,
          });
        }
        if (tieneConcepto) {
          return postTfactura("GetPreciosPorConcepto", {
            ConceptoID: concepto_id,
          });
        }
        if (tieneLista) {
          return postTfactura("GetPreciosPorLista", {
            ListaPrecioID: lista_precio_id,
          });
        }
        return {
          error:
            "Indicá al menos concepto_id o lista_precio_id para consultar precios.",
        };
      })
  );

  // ==========================================================================
  // TOOLS DE ESCRITURA (14) — TODAS REQUIEREN confirmado=true EXPLÍCITO
  // ==========================================================================

  server.registerTool(
    "tfactura_crear_compra",
    {
      description:
        "Crea una compra en Tango Factura Online (POST Services/Facturacion/CrearCompra). " +
        "Campos habituales (CompraModel): ProveedorID, TipoMovimientoID, NumeradorID (opc), FormaPagoID, " +
        "Fecha (yyyy-MM-dd), FechaContable (yyyy-MM-dd), PuntoVentaCodigo (ej '00001'), NumeroComprobante (int), " +
        "CAE, EsElectronico, MonedaID, MonedaCotizacion (1.0 para Pesos), Observaciones, Subtotal, TotalIVA, " +
        "TotalNoGravado, TotalExento, TotalOtrosImpuestos, TotalImporte, Renglones, Vencimientos, " +
        "OtrosImpuestos (lista de {ImpuestoID, AlicuotaImpuestoID, Alicuota, BaseImponible, Importe} obligatoria para IVA u otros tributos sin renglones), " +
        "MediosDePago (si es Contado mostrador: [{CuentaID, Importe, Descripcion}]). " +
        "IMPORTANTE: No enviar con confirmado=true sin aprobación explícita del usuario. Tras crear, consultar tfactura_obtener_movimiento para verificar Impuestos y obtener UrlPDF.",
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
        return okJson({
          error_validacion: true,
          accion: "CrearCompra",
          errores,
          datos_recibidos: datos,
        });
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
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen (destacar impacto fiscal ante AFIP/ARCA). Luego consultar tfactura_obtener_movimiento para entregar UrlPDF.",
      inputSchema: {
        datos_factura: jsonObjectSchema.describe(
          "Payload completo para CrearFactura."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_factura, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearFactura", datos_factura)
        );
      }
      return ejecutarSeguro(() => postTfactura("CrearFactura", datos_factura));
    }
  );

  server.registerTool(
    "tfactura_crear_credito_debito",
    {
      description:
        "Emite una Nota de Crédito o Nota de Débito en Tango Factura Online. " +
        "tipo: 'credito' (CrearCredito), 'credito_por_importe' (CrearCreditoPorImporte), " +
        "'credito_a_cuenta' (CrearCreditoACuenta) o 'debito_por_importe' (CrearDebitoPorImporte). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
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
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion(accion, datos_comprobante));
      }
      return ejecutarSeguro(() => postTfactura(accion, datos_comprobante));
    }
  );

  server.registerTool(
    "tfactura_crear_recibo_cobranza",
    {
      description:
        "Crea un recibo de cobranza en Tango Factura Online (CrearReciboCobranza). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_recibo: jsonObjectSchema.describe(
          "Payload para CrearReciboCobranza."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_recibo, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearReciboCobranza", datos_recibo)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("CrearReciboCobranza", datos_recibo)
      );
    }
  );

  server.registerTool(
    "tfactura_crear_pago",
    {
      description:
        "Crea un pago a proveedor en Tango Factura Online (CrearPago). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_pago: jsonObjectSchema.describe("Payload para CrearPago."),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_pago, confirmado }) => {
      if (!confirmado) {
        return okJson(respuestaRequiereConfirmacion("CrearPago", datos_pago));
      }
      return ejecutarSeguro(() => postTfactura("CrearPago", datos_pago));
    }
  );

  server.registerTool(
    "tfactura_crear_presupuesto",
    {
      description:
        "Crea un presupuesto en Tango Factura Online (CrearPresupuesto). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_presupuesto: jsonObjectSchema.describe(
          "Payload para CrearPresupuesto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_presupuesto, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearPresupuesto", datos_presupuesto)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("CrearPresupuesto", datos_presupuesto)
      );
    }
  );

  server.registerTool(
    "tfactura_crear_remito_venta",
    {
      description:
        "Crea un remito de venta en Tango Factura Online (CrearRemitoVenta). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_remito: jsonObjectSchema.describe(
          "Payload para CrearRemitoVenta."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_remito, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearRemitoVenta", datos_remito)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("CrearRemitoVenta", datos_remito)
      );
    }
  );

  server.registerTool(
    "tfactura_autorizar_movimiento",
    {
      description:
        "Autoriza ante AFIP/ARCA un movimiento electrónico pendiente (AutorizarMovimiento). " +
        "IMPORTANTE: Operación con impacto fiscal irreversible. No enviar con confirmado=true sin aprobación explícita del usuario.",
      inputSchema: {
        movimiento_id: z
          .number()
          .int()
          .describe("ID del movimiento a autorizar ante AFIP/ARCA."),
        confirmado: confirmadoSchema,
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ movimiento_id, confirmado }) => {
      const payload = { MovimientoID: movimiento_id };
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
        "Envía un comprobante electrónico por correo electrónico (EnviarComprobanteElectronico). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_envio: jsonObjectSchema.describe(
          "Payload para EnviarComprobanteElectronico."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_envio, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion(
            "EnviarComprobanteElectronico",
            datos_envio
          )
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("EnviarComprobanteElectronico", datos_envio)
      );
    }
  );

  server.registerTool(
    "tfactura_crear_cliente",
    {
      description:
        "Da de alta un nuevo cliente en Tango Factura Online (CrearCliente). Verificar duplicados antes con tfactura_listar_clientes. " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_cliente: jsonObjectSchema.describe("Payload para CrearCliente."),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_cliente, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearCliente", datos_cliente)
        );
      }
      return ejecutarSeguro(() => postTfactura("CrearCliente", datos_cliente));
    }
  );

  server.registerTool(
    "tfactura_modificar_cliente",
    {
      description:
        "Modifica los datos de un cliente existente en Tango Factura Online (ModificarCliente). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_cliente: jsonObjectSchema.describe(
          "Payload para ModificarCliente."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_cliente, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("ModificarCliente", datos_cliente)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("ModificarCliente", datos_cliente)
      );
    }
  );

  server.registerTool(
    "tfactura_crear_producto",
    {
      description:
        "Da de alta un nuevo producto o servicio en Tango Factura Online (CrearProducto). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_producto: jsonObjectSchema.describe(
          "Payload para CrearProducto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_producto, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("CrearProducto", datos_producto)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("CrearProducto", datos_producto)
      );
    }
  );

  server.registerTool(
    "tfactura_modificar_producto",
    {
      description:
        "Modifica un producto o servicio existente en Tango Factura Online (ModificarProducto). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_producto: jsonObjectSchema.describe(
          "Payload para ModificarProducto."
        ),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_producto, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("ModificarProducto", datos_producto)
        );
      }
      return ejecutarSeguro(() =>
        postTfactura("ModificarProducto", datos_producto)
      );
    }
  );

  server.registerTool(
    "tfactura_ajuste_stock",
    {
      description:
        "Registra un ajuste de stock en Tango Factura Online (AjusteStock). " +
        "IMPORTANTE: No enviar con confirmado=true sin que el usuario haya aprobado el resumen.",
      inputSchema: {
        datos_ajuste: jsonObjectSchema.describe("Payload para AjusteStock."),
        confirmado: confirmadoSchema,
      },
      annotations: WRITE_ANNOTATIONS,
    },
    async ({ datos_ajuste, confirmado }) => {
      if (!confirmado) {
        return okJson(
          respuestaRequiereConfirmacion("AjusteStock", datos_ajuste)
        );
      }
      return ejecutarSeguro(() => postTfactura("AjusteStock", datos_ajuste));
    }
  );

  return server;
}
