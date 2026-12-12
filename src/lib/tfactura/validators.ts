// Validadores y helpers de confirmación fieles a mcp_tfactura.py para Tango Factura Online.

export interface ResultadoValidacionCompra {
  datos: Record<string, unknown>;
  errores: string[];
}

export interface RespuestaConfirmacion {
  requiere_confirmacion: true;
  accion: string;
  resumen_envio: Record<string, unknown>;
  instruccion: string;
}

const CAMPOS_OBLIGATORIOS_OTROS_IMPUESTOS = [
  "ImpuestoID",
  "AlicuotaImpuestoID",
  "Alicuota",
  "BaseImponible",
  "Importe",
] as const;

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

// Normaliza y valida el payload de CrearCompra según el contrato oficial CompraModel de Tango Factura.
// Previene que se ignoren alícuotas de IVA/impuestos o que falle por campos nullable faltantes.
export function normalizarYValidarCompra(
  datosCompra: Record<string, unknown>
): ResultadoValidacionCompra {
  const datos: Record<string, unknown> = { ...datosCompra };
  const errores: string[] = [];

  // 1) En CompraModel (nivel cabecera), la colección de impuestos/alícuotas se llama 'OtrosImpuestos'
  // ('Impuestos' solo aplica dentro de cada ítem de 'Renglones' y es ignorado si viene en la raíz).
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

  // 2) Evitar error 1011 ('Nullable object must have a value.') si llega MonedaID sin MonedaCotizacion
  if (
    datos.MonedaID !== undefined &&
    datos.MonedaID !== null &&
    (datos.MonedaCotizacion === undefined || datos.MonedaCotizacion === null)
  ) {
    datos.MonedaCotizacion = 1.0;
  }

  // 3) Validar que en compras sin renglones con IVA u otros impuestos se informe 'OtrosImpuestos' completo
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
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          errores.push(
            `OtrosImpuestos[${numeroFila}] debe ser un objeto JSON válido.`
          );
          return;
        }
        const fila = item as Record<string, unknown>;
        const faltantes = CAMPOS_OBLIGATORIOS_OTROS_IMPUESTOS.filter(
          (campo) => fila[campo] === undefined || fila[campo] === null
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
