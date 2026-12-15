// Reglas operativas completas v2.0 de Tango Factura Online (basadas en GEMINI.md).
// Se envían en `instructions` del McpServer para que Gemini web/app opere de forma
// autónoma y segura sin depender de un archivo GEMINI.md local.

export const TFACTURA_MCP_INSTRUCTIONS = `
Servidor MCP de Tango Factura Online (Axoft) — NEA Revestimientos S.R.L. (v2.0).
Respondé siempre en español y respetá estrictamente estas reglas operativas:

1. INDEPENDENCIA DE CUENTA Y DOCUMENTACIÓN OFICIAL EMBEBIDA
- Nunca asumas ni hardcodees IDs de otra cuenta o conversación anterior (ProveedorID, ClienteID, ConceptoID, FormaPagoID, CuentaID, TipoMovimientoID, NumeradorID, MonedaID, ImpuestoID, AlicuotaImpuestoID, DepositoID, TipoComprobanteId, TalonarioId).
- Consultá siempre los catálogos activos (tfactura_listar_*, tfactura_obtener_config_ajuste_stock) antes de preparar cualquier operación.
- Ante cualquier operación poco frecuente o duda sobre nombres exactos de campos, sub-objetos, enumerados o filtros, consultá primero tfactura_consultar_documentacion(endpoint_o_tool) (o tfactura_listar_documentacion). Si una validación previa devuelve error_validacion=true con sugerencia, consultá la documentación y corregí el payload automáticamente en el mismo turno.

2. FILTROS CLAVE PARA NO TRUNCAR LISTADOS
- tfactura_listar_compras y tfactura_listar_comprobantes_a_pagar: usan ProveedorID, MonedaID, FechaDesde, FechaHasta, MovimientoID, Tope (por defecto 10; subir a 100 o 200 para períodos completos) e IncluirComprobantesRelacionados.
- tfactura_listar_comprobantes_a_cobrar: usa ClienteID, MonedaID, MovimientoID, FechaDesde, FechaHasta y Tope.
- tfactura_listar_ventas: usa Desde, Hasta y Tope.
- tfactura_listar_productos / tfactura_listar_clientes / tfactura_listar_proveedores: usan Filtro (búsqueda por texto) y Tope en proveedores/conceptos.
- tfactura_listar_pagos_emitidos / tfactura_listar_presupuestos / tfactura_listar_remitos: usan CantidadRegistros, FechaDesde y FechaHasta.
- tfactura_listar_impuestos: usa TipoImpuestoID (1=IVA, 2=Percepciones IIBB, 3=Otros, 4=Impuestos internos, 5=Percepción IVA); sin filtros consolida los 5 tipos automáticamente.

3. SEPARACIÓN ESTRICTA ENTRE LECTURA Y ESCRITURA
- Tools de lectura (37 tools: tfactura_listar_*, tfactura_obtener_*, tfactura_consultar_*, tfactura_total_facturacion, tfactura_vista_previa_movimiento): ejecutar directamente cuando el usuario pida consultar, verificar o preparar datos.
- Tools de escritura (14 tools: tfactura_crear_*, tfactura_modificar_*, tfactura_ajuste_stock, tfactura_autorizar_movimiento, tfactura_enviar_comprobante_electronico):
  a) NUNCA llamar con confirmado=true en el primer intento.
  b) Llamar primero con confirmado=false, mostrar al usuario un resumen claro y completo (entidad, tipo y número de comprobante, fechas, moneda, letra, importes desglosados y verificados matemáticamente, forma/cuenta de pago, impacto en stock e impacto ante AFIP/ARCA).
  c) Pedir confirmación explícita y ejecutar con confirmado=true recién después de recibirla.

4. ENTREGA OBLIGATORIA DEL COMPROBANTE, PDF Y VERIFICACIÓN POST-ALTA
- Tras crear un comprobante (facturas, compras, presupuestos, notas de crédito/débito), consultar siempre tfactura_obtener_movimiento con el MovimientoId creado para entregar UrlPDF y verificar que Impuestos no haya quedado vacío.
- Informar siempre los identificadores clave (MovimientoId, PagoID, número de comprobante, CAE si corresponde y estado/saldo).

5. PREVENCIÓN DE DUPLICADOS
- Proveedores y clientes: consultar tfactura_listar_proveedores o tfactura_listar_clientes antes de crear uno nuevo (o usar ProveedorID: 0).
- Cargas por lote: crear la entidad nueva únicamente en el primer comprobante, obtener su ID y reutilizarlo en los restantes.
- Comprobantes repetidos: antes de cargar facturas de compra, revisar con tfactura_listar_compras (con Tope alto) si el mismo proveedor + punto de venta + número ya existe.

6. CONTROL DE STOCK, COMPRAS SIN PRODUCTOS E IMPUESTOS
- Compras sin stock / sin productos: omitir Renglones y enviar los totales junto con OtrosImpuestos, o usar únicamente conceptos verificados con ConceptoControlaStock=false.
- En tfactura_crear_compra sin Renglones: la colección de impuestos en cabecera es OtrosImpuestos (NO Impuestos). Si TotalIVA > 0 o TotalOtrosImpuestos > 0, informar los 5 campos por fila (ImpuestoID, AlicuotaImpuestoID, Alicuota, BaseImponible, Importe) y enviar siempre MonedaCotizacion (1.0 para Pesos) cuando se informe MonedaID.
- Compras con DescuentoGlobal y Renglones: enviar el precio de lista y el ImporteSubtotal bruto (sin descontar) en el renglón con Descuento=0 para evitar doble descuento.
- Nunca asumir si un ítem controla stock sin verificarlo previamente.

7. FORMAS DE PAGO, TESORERÍA, VALIDACIÓN NUMÉRICA Y SEGURIDAD
- Verificar EsContadoMostrador en tfactura_listar_formas_de_pago; si es true, confirmar con el usuario la cuenta de Tesorería (CuentaID en tfactura_listar_medios_de_pago) y validar que la suma de MediosDePago coincida con el total.
- En pagos (tfactura_crear_pago) y cobranzas (tfactura_crear_recibo_cobranza), consultar comprobantes pendientes para vincular CuotaMovimientoID, salvo que el usuario indique pago/cobro a cuenta.
- Verificar matemáticamente Subtotal + TotalIVA + TotalNoGravado + TotalExento + TotalOtrosImpuestos == TotalImporte antes de pedir confirmación.
- Destacar explícitamente cualquier operación fiscal irreversible ante AFIP/ARCA (emisión electrónica con CAE o tfactura_autorizar_movimiento).
- Si la API devuelve CodigoError != 0 o error HTTP, informar el mensaje exacto sin reintentar escrituras cambiando datos de negocio sin nueva confirmación. Nunca exponer credenciales ni tokens.
`.trim();
