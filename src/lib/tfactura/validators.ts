// Validadores, normalizadores previos y helpers de respuesta fieles a mcp_tfactura.py v2.0.
// Permiten detectar errores de contrato antes de llamar a Tango Factura y sugerir la documentación oficial.

export interface ResultadoValidacion {
  datos: Record<string, unknown>;
  errores: string[];
}

export type ResultadoValidacionCompra = ResultadoValidacion;

export interface RespuestaConfirmacion {
  requiere_confirmacion: true;
  accion: string;
  resumen_envio: Record<string, unknown>;
  instruccion: string;
}

export interface RespuestaErrorValidacion {
  error_validacion: true;
  accion: string;
  errores: string[];
  datos_recibidos: Record<string, unknown>;
  sugerencia?: string;
}

const CAMPOS_OBLIGATORIOS_OTROS_IMPUESTOS = [
  "ImpuestoID",
  "AlicuotaImpuestoID",
  "Alicuota",
  "BaseImponible",
  "Importe",
] as const;

const LETRAS_VALIDAS_VENTA = new Set(["A", "B", "C", "M", "E"]);
const TIPOS_AJUSTE_VALIDOS = new Set([
  "e",
  "entrada",
  "s",
  "salida",
  "i",
  "inventario",
]);

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return Boolean(valor) && typeof valor === "object" && !Array.isArray(valor);
}

function esVacio(valor: unknown): boolean {
  if (valor === undefined || valor === null) return true;
  if (typeof valor === "string") return valor.trim().length === 0;
  if (Array.isArray(valor)) return valor.length === 0;
  return false;
}

// Construye la respuesta estándar cuando una operación de escritura aún no fue confirmada por el usuario
export function respuestaRequiereConfirmacion(
  accion: string,
  datos: Record<string, unknown>
): RespuestaConfirmacion {
  return {
    requiere_confirmacion: true,
    accion,
    resumen_envio: datos,
    instruccion:
      "Mostrá este resumen al usuario y pedí confirmación explícita antes de volver a llamar con confirmado=true.",
  };
}

// Construye la respuesta uniforme cuando fallan las validaciones locales previas
export function respuestaErrorValidacion(
  accion: string,
  errores: string[],
  datos: Record<string, unknown>,
  endpointDoc?: string
): RespuestaErrorValidacion {
  const resp: RespuestaErrorValidacion = {
    error_validacion: true,
    accion,
    errores,
    datos_recibidos: datos,
  };
  if (endpointDoc) {
    resp.sugerencia = `Consultá el esquema exacto con tfactura_consultar_documentacion('${endpointDoc}').`;
  }
  return resp;
}

// 1) CrearCompra (CompraModel)
export function normalizarYValidarCompra(
  datosCompra: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosCompra };
  const errores: string[] = [];

  // En CompraModel (nivel cabecera), la colección de impuestos/alícuotas se llama 'OtrosImpuestos'
  // ('Impuestos' solo existe dentro de cada ítem de 'Renglones').
  if ("Impuestos" in datos) {
    const impuestosRaiz = datos.Impuestos;
    delete datos.Impuestos;

    const tieneImpuestosRaiz = Array.isArray(impuestosRaiz)
      ? impuestosRaiz.length > 0
      : Boolean(impuestosRaiz);
    const tieneOtrosImpuestos = Array.isArray(datos.OtrosImpuestos)
      ? datos.OtrosImpuestos.length > 0
      : Boolean(datos.OtrosImpuestos);

    if (tieneImpuestosRaiz && !tieneOtrosImpuestos) {
      datos.OtrosImpuestos = impuestosRaiz;
    }
  }

  // Evitar error 1011 ('Nullable object must have a value.') si se envía MonedaID sin MonedaCotizacion
  if (
    datos.MonedaID !== undefined &&
    datos.MonedaID !== null &&
    (datos.MonedaCotizacion === undefined || datos.MonedaCotizacion === null)
  ) {
    datos.MonedaCotizacion = 1.0;
  }

  // Campos requeridos en CompraModel (solo cuando el payload representa una compra completa o ProveedorID=0)
  if (
    (datos.ProveedorID === undefined || datos.ProveedorID === null) &&
    datos.TipoMovimientoID !== undefined &&
    datos.TipoMovimientoID !== null
  ) {
    errores.push(
      "Falta 'ProveedorID' (0 para crear proveedor nuevo o ID desde tfactura_listar_proveedores)."
    );
  }
  if (datos.ProveedorID === 0) {
    if (esVacio(datos.RazonSocial)) {
      errores.push(
        "Cuando ProveedorID = 0 es obligatorio informar 'RazonSocial'."
      );
    }
    if (
      datos.PerfilImpositivoID === undefined ||
      datos.PerfilImpositivoID === null ||
      datos.PerfilImpositivoID === 0
    ) {
      errores.push(
        "Cuando ProveedorID = 0 es obligatorio informar 'PerfilImpositivoID'."
      );
    }
  }

  // Validar que en compras sin renglones con IVA u otros impuestos se informe 'OtrosImpuestos' completo
  const renglones = datos.Renglones;
  const sinRenglones =
    !renglones || (Array.isArray(renglones) && renglones.length === 0);

  const totalIva = Number(datos.TotalIVA ?? 0) || 0;
  const totalOtros = Number(datos.TotalOtrosImpuestos ?? 0) || 0;
  const otrosImpuestos = datos.OtrosImpuestos;

  if (sinRenglones && (totalIva > 0 || totalOtros > 0)) {
    if (!Array.isArray(otrosImpuestos) || otrosImpuestos.length === 0) {
      errores.push(
        "La compra sin Renglones tiene TotalIVA o TotalOtrosImpuestos > 0 pero no incluye 'OtrosImpuestos'. " +
          "Debés informar 'OtrosImpuestos' (ImpuestoID, AlicuotaImpuestoID, Alicuota, BaseImponible, Importe) " +
          "para que las alícuotas se graben correctamente en el Libro IVA Compras."
      );
    } else {
      otrosImpuestos.forEach((item, index) => {
        const numeroFila = index + 1;
        if (!esObjetoPlano(item)) {
          errores.push(
            `OtrosImpuestos[${numeroFila}] debe ser un objeto JSON válido.`
          );
          return;
        }
        const faltantes = CAMPOS_OBLIGATORIOS_OTROS_IMPUESTOS.filter(
          (campo) => item[campo] === undefined || item[campo] === null
        );
        if (faltantes.length > 0) {
          errores.push(
            `OtrosImpuestos[${numeroFila}] no contiene los campos obligatorios: ${faltantes.join(", ")}.`
          );
        }
      });
    }
  }

  return { datos, errores };
}

// 2) CrearFactura / CrearCreditoACuenta (Facturacion)
export function normalizarYValidarFactura(
  datosFactura: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosFactura };
  const errores: string[] = [];

  if ("Observaciones" in datos && !("Observacion" in datos)) {
    datos.Observacion = datos.Observaciones;
    delete datos.Observaciones;
  }

  if (esVacio(datos.Letra)) {
    errores.push("Falta 'Letra' ('A', 'B', 'C' o 'M').");
  } else {
    const letraUpper = String(datos.Letra).trim().toUpperCase();
    if (!LETRAS_VALIDAS_VENTA.has(letraUpper)) {
      errores.push(
        `Letra inválida '${String(datos.Letra)}'. Valores habituales: A, B, C, M, E.`
      );
    }
  }

  const detalles = datos.DetallesMovimiento;
  if (!Array.isArray(detalles) || detalles.length === 0) {
    errores.push(
      "Falta 'DetallesMovimiento' (lista con al menos un ítem: ProductoCodigo/ProductoNombre, Cantidad, Precio)."
    );
  } else {
    detalles.forEach((item, idx) => {
      const n = idx + 1;
      if (!esObjetoPlano(item)) {
        errores.push(`DetallesMovimiento[${n}] debe ser un objeto JSON.`);
        return;
      }
      if (
        item.Cantidad === undefined ||
        item.Cantidad === null ||
        item.Precio === undefined ||
        item.Precio === null
      ) {
        errores.push(
          `DetallesMovimiento[${n}] requiere 'Cantidad' y 'Precio'.`
        );
      }
      if (esVacio(item.ProductoCodigo) && esVacio(item.ProductoNombre)) {
        errores.push(
          `DetallesMovimiento[${n}] requiere 'ProductoCodigo' o 'ProductoNombre'.`
        );
      }
    });
  }

  return { datos, errores };
}

// 3) CrearCredito / CrearCreditoPorImporte / CrearCreditoACuenta / CrearDebitoPorImporte
export function normalizarYValidarCreditoDebito(
  tipo: string,
  datosComprobante: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosComprobante };
  const errores: string[] = [];

  if ("MovimientoID" in datos && !("MovimientoId" in datos)) {
    datos.MovimientoId = datos.MovimientoID;
    delete datos.MovimientoID;
  }

  if (tipo === "credito_a_cuenta") {
    return normalizarYValidarFactura(datos);
  }

  if (
    esVacio(datos.MovimientoId) &&
    esVacio(datos.NroFactura) &&
    esVacio(datos.CAICAE)
  ) {
    errores.push("Falta 'MovimientoId' (ID de la factura referenciada).");
  }

  if (tipo === "credito_por_importe" || tipo === "debito_por_importe") {
    const importe = Number(datos.Importe);
    if (
      datos.Importe === undefined ||
      datos.Importe === null ||
      Number.isNaN(importe) ||
      importe <= 0
    ) {
      errores.push("Falta 'Importe' (debe ser un número mayor a 0).");
    }
  }

  return { datos, errores };
}

// 4) CrearPago (PagoModel)
export function normalizarYValidarPago(
  datosPago: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosPago };
  const errores: string[] = [];

  if (
    datos.MonedaID !== undefined &&
    datos.MonedaID !== null &&
    (datos.MonedaCotizacion === undefined || datos.MonedaCotizacion === null)
  ) {
    datos.MonedaCotizacion = 1.0;
  }

  for (const campo of ["ProveedorID", "TipoMovimientoID", "NumeradorID"] as const) {
    if (datos[campo] === undefined || datos[campo] === null) {
      errores.push(`Falta el campo requerido '${campo}'.`);
    }
  }

  const medios = datos.MediosDePago;
  if (!Array.isArray(medios) || medios.length === 0) {
    errores.push(
      "Falta 'MediosDePago' (al menos un medio con CuentaID e Importe)."
    );
  } else {
    medios.forEach((m, idx) => {
      const n = idx + 1;
      if (
        !esObjetoPlano(m) ||
        m.CuentaID === undefined ||
        m.CuentaID === null ||
        m.Importe === undefined ||
        m.Importe === null
      ) {
        errores.push(`MediosDePago[${n}] requiere 'CuentaID' e 'Importe'.`);
      }
    });
  }

  const comprobantes = datos.ComprobantesAPagar;
  if (Array.isArray(comprobantes)) {
    comprobantes.forEach((c, idx) => {
      const n = idx + 1;
      if (
        !esObjetoPlano(c) ||
        c.CuotaMovimientoID === undefined ||
        c.CuotaMovimientoID === null ||
        c.ImporteAPagar === undefined ||
        c.ImporteAPagar === null
      ) {
        errores.push(
          `ComprobantesAPagar[${n}] requiere 'CuotaMovimientoID' e 'ImporteAPagar'.`
        );
      }
    });
  }

  return { datos, errores };
}

// 5) CrearReciboCobranza (ReciboCobranzaModel)
export function normalizarYValidarReciboCobranza(
  datosRecibo: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosRecibo };
  const errores: string[] = [];

  if (
    datos.MonedaID !== undefined &&
    datos.MonedaID !== null &&
    (datos.MonedaCotizacion === undefined || datos.MonedaCotizacion === null)
  ) {
    datos.MonedaCotizacion = 1.0;
  }

  for (const campo of ["ClienteID", "TipoMovimientoID", "NumeradorID"] as const) {
    if (datos[campo] === undefined || datos[campo] === null) {
      errores.push(`Falta el campo requerido '${campo}'.`);
    }
  }

  const medios = datos.MediosDePago;
  if (!Array.isArray(medios) || medios.length === 0) {
    errores.push(
      "Falta 'MediosDePago' (al menos un medio con CuentaID e Importe)."
    );
  } else {
    medios.forEach((m, idx) => {
      const n = idx + 1;
      if (
        !esObjetoPlano(m) ||
        m.CuentaID === undefined ||
        m.CuentaID === null ||
        m.Importe === undefined ||
        m.Importe === null
      ) {
        errores.push(`MediosDePago[${n}] requiere 'CuentaID' e 'Importe'.`);
      }
    });
  }

  const comprobantes = datos.ComprobantesACobrar;
  if (Array.isArray(comprobantes)) {
    comprobantes.forEach((c, idx) => {
      const n = idx + 1;
      if (
        !esObjetoPlano(c) ||
        c.CuotaMovimientoID === undefined ||
        c.CuotaMovimientoID === null ||
        c.ImporteACobrar === undefined ||
        c.ImporteACobrar === null
      ) {
        errores.push(
          `ComprobantesACobrar[${n}] requiere 'CuotaMovimientoID' e 'ImporteACobrar'.`
        );
      }
    });
  }

  return { datos, errores };
}

// 6) CrearPresupuesto (Presupuesto)
export function normalizarYValidarPresupuesto(
  datosPresupuesto: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosPresupuesto };
  const errores: string[] = [];

  if ("Observaciones" in datos && !("Observacion" in datos)) {
    datos.Observacion = datos.Observaciones;
    delete datos.Observaciones;
  }

  const detalles = datos.DetallesMovimiento;
  if (!Array.isArray(detalles) || detalles.length === 0) {
    errores.push(
      "Falta 'DetallesMovimiento' (obligatorio, al menos un ítem con Cantidad y Precio)."
    );
  } else {
    detalles.forEach((item, idx) => {
      const n = idx + 1;
      if (
        !esObjetoPlano(item) ||
        item.Cantidad === undefined ||
        item.Cantidad === null ||
        item.Precio === undefined ||
        item.Precio === null
      ) {
        errores.push(
          `DetallesMovimiento[${n}] requiere 'Cantidad' y 'Precio'.`
        );
      }
    });
  }

  if (
    datos.NumeradorID !== undefined &&
    datos.NumeradorID !== null &&
    (datos.TipoMovimientoID === undefined || datos.TipoMovimientoID === null)
  ) {
    errores.push(
      "Si informás 'NumeradorID', debés informar también 'TipoMovimientoID'."
    );
  }

  return { datos, errores };
}

// 7) CrearRemitoVenta (RemitoVentaModel)
export function normalizarYValidarRemitoVenta(
  datosRemito: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosRemito };
  const errores: string[] = [];

  for (const campo of [
    "TipoMovimientoID",
    "NumeradorID",
    "VendedorUsuarioSistemaID",
    "PerfilImpositivoID",
  ] as const) {
    if (datos[campo] === undefined || datos[campo] === null) {
      errores.push(`Falta el campo requerido '${campo}'.`);
    }
  }

  if (
    (datos.ClienteID === undefined ||
      datos.ClienteID === null ||
      datos.ClienteID === 0) &&
    esVacio(datos.RazonSocial)
  ) {
    errores.push(
      "Si ClienteID es 0 u omitido, es obligatorio informar 'RazonSocial'."
    );
  }

  if (
    datos.EsValorizado &&
    (datos.MonedaID === undefined || datos.MonedaID === null)
  ) {
    errores.push(
      "Cuando EsValorizado=true es obligatorio informar 'MonedaID'."
    );
  }

  if (datos.EsDevolucion) {
    if (esVacio(datos.RemitosADevolucion)) {
      errores.push(
        "Cuando EsDevolucion=true es obligatorio informar 'RemitosADevolucion'."
      );
    }
  } else if (esVacio(datos.Renglones) && esVacio(datos.Comprobantes)) {
    errores.push(
      "Debés informar 'Renglones' directos o 'Comprobantes' pendientes de remitir."
    );
  }

  return { datos, errores };
}

// 8) AjusteStock (AjustarStockApiModel)
export function normalizarYValidarAjusteStock(
  datosAjuste: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosAjuste };
  const errores: string[] = [];

  if ("TipoComprobanteID" in datos && !("TipoComprobanteId" in datos)) {
    datos.TipoComprobanteId = datos.TipoComprobanteID;
    delete datos.TipoComprobanteID;
  }
  if ("TalonarioID" in datos && !("TalonarioId" in datos)) {
    datos.TalonarioId = datos.TalonarioID;
    delete datos.TalonarioID;
  }

  if (
    datos.TipoComprobanteId === undefined ||
    datos.TipoComprobanteId === null
  ) {
    errores.push(
      "Falta 'TipoComprobanteId' (obtenelo con tfactura_obtener_config_ajuste_stock)."
    );
  }
  if (datos.TalonarioId === undefined || datos.TalonarioId === null) {
    errores.push(
      "Falta 'TalonarioId' (obtenelo con tfactura_obtener_config_ajuste_stock)."
    );
  }

  const ajustes = datos.Ajustes;
  if (!Array.isArray(ajustes) || ajustes.length === 0) {
    errores.push("Falta 'Ajustes' (lista con al menos un ítem de stock).");
  } else {
    ajustes.forEach((item, idx) => {
      const n = idx + 1;
      if (!esObjetoPlano(item)) {
        errores.push(`Ajustes[${n}] debe ser un objeto JSON.`);
        return;
      }
      for (const c of [
        "CodigoDeposito",
        "CodigoProducto",
        "Cantidad",
        "TipoAjuste",
      ] as const) {
        if (item[c] === undefined || item[c] === null || item[c] === "") {
          errores.push(`Ajustes[${n}] requiere '${c}'.`);
        }
      }
      const tipoAj = String(item.TipoAjuste ?? "")
        .trim()
        .toLowerCase();
      if (tipoAj && !TIPOS_AJUSTE_VALIDOS.has(tipoAj)) {
        errores.push(
          `Ajustes[${n}].TipoAjuste inválido ('${String(item.TipoAjuste)}'). Valores válidos: e / entrada, s / salida, i / inventario.`
        );
      }
    });
  }

  return { datos, errores };
}

// 9) EnviarComprobanteElectronico (EnviarMovimientoModel)
export function normalizarYValidarEnvio(
  datosEnvio: Record<string, unknown>
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosEnvio };
  const errores: string[] = [];

  if ("MovimientoID" in datos && !("MovimientoId" in datos)) {
    datos.MovimientoId = datos.MovimientoID;
    delete datos.MovimientoID;
  }
  if (esVacio(datos.MovimientoId)) {
    errores.push("Falta 'MovimientoId'.");
  }
  if (esVacio(datos.ClienteEmail)) {
    errores.push("Falta 'ClienteEmail'.");
  }

  return { datos, errores };
}

// 10) CrearCliente / ModificarCliente (ClienteModel)
export function validarCliente(
  datosCliente: Record<string, unknown>,
  esModificacion: boolean
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosCliente };
  const errores: string[] = [];

  if ("ClienteID" in datos && !("ClienteId" in datos)) {
    datos.ClienteId = datos.ClienteID;
    delete datos.ClienteID;
  }
  if (esModificacion && esVacio(datos.ClienteId)) {
    errores.push("Para ModificarCliente es obligatorio informar 'ClienteId'.");
  }
  if (esVacio(datos.ClienteNombre)) {
    errores.push("Falta 'ClienteNombre'.");
  }
  if (
    datos.ClientePerfil !== undefined &&
    datos.ClientePerfil !== null &&
    datos.ClientePerfil !== 1 &&
    datos.ClientePerfil !== 2 &&
    datos.ClientePerfil !== 3
  ) {
    errores.push(
      "ClientePerfil debe ser 1 (Cliente), 2 (Proveedor) o 3 (Cliente/Proveedor)."
    );
  }

  return { datos, errores };
}

// 11) CrearProducto / ModificarProducto (ProductoModel)
export function validarProducto(
  datosProducto: Record<string, unknown>,
  esModificacion: boolean
): ResultadoValidacion {
  const datos: Record<string, unknown> = { ...datosProducto };
  const errores: string[] = [];

  if ("ProductoID" in datos && !("ProductoId" in datos)) {
    datos.ProductoId = datos.ProductoID;
    delete datos.ProductoID;
  }
  if (
    esModificacion &&
    esVacio(datos.ProductoId) &&
    esVacio(datos.ProductoCodigo)
  ) {
    errores.push(
      "Para ModificarProducto es obligatorio informar 'ProductoId' o 'ProductoCodigo'."
    );
  }
  if (esVacio(datos.ProductoNombre)) {
    errores.push("Falta 'ProductoNombre'.");
  }

  return { datos, errores };
}
