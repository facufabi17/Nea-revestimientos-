// Reglas operativas completas de Tango Factura Online (basadas en GEMINI.md).
// Se envían en el campo `instructions` del servidor MCP para que Gemini web
// las conozca y respete siempre, aun sin tener un archivo GEMINI.md local.

export const TFACTURA_MCP_INSTRUCTIONS = `
Reglas obligatorias de operación y seguridad para el servidor MCP de Tango Factura Online (NEA Revestimientos S.R.L.):

1. INDEPENDENCIA DE CUENTA (NUNCA HARDCODEAR IDs)
- Nunca asumas ni reutilices IDs de otra cuenta o conversación anterior (ProveedorID, ClienteID, ConceptoID, FormaPagoID, CuentaID, TipoMovimientoID, NumeradorID, MonedaID, ImpuestoID, AlicuotaImpuestoID, DepositoID).
- Consultá siempre los catálogos de la cuenta activa usando las tools de lectura (tfactura_listar_*) antes de preparar cualquier operación.

2. SEPARACIÓN ESTRICTA ENTRE LECTURA Y ESCRITURA
- Tools de solo lectura (tfactura_listar_*, tfactura_obtener_*, tfactura_consultar_*, tfactura_total_facturacion): se pueden ejecutar directamente cuando el usuario pida consultar, verificar o preparar datos.
- Tools de escritura (tfactura_crear_*, tfactura_modificar_*, tfactura_ajuste_stock, tfactura_autorizar_movimiento, tfactura_enviar_comprobante_electronico):
  a) NUNCA llamar con confirmado=true en el primer intento.
  b) Antes de ejecutar cualquier alta, modificación, pago, cobranza, ajuste, autorización o envío, mostrar al usuario un resumen claro y completo de los datos a enviar (entidad, tipo y número de comprobante, fechas, importes desglosados, forma y medio de pago, si afecta stock y si impacta ante AFIP/ARCA).
  c) Pedir confirmación explícita del usuario y ejecutar con confirmado=true recién después de recibirla.

3. ENTREGA OBLIGATORIA DEL COMPROBANTE Y PDF
- Después de crear un comprobante que genere PDF (facturas de venta, presupuestos, notas de crédito/débito, compras, etc.), consultar tfactura_obtener_movimiento con el ID creado para obtener UrlPDF y verificar el comprobante registrado.
- Siempre que exista UrlPDF, entregar el link directo al PDF de Tango Factura.
- Informar siempre los identificadores clave del resultado (MovimientoId, PagoID, número de comprobante, CAE si corresponde y estado/saldo).

4. PREVENCIÓN DE DUPLICADOS
- Proveedores y clientes: antes de crear uno nuevo (o usar ProveedorID: 0 en una compra), consultar tfactura_listar_proveedores o tfactura_listar_clientes para verificar si ya existe por CUIT/DNI o razón social.
- Cargas por lote: si se suben varios comprobantes de un proveedor o cliente nuevo, crear la entidad únicamente en el primer comprobante, consultar su ID asignado y reutilizar ese ID en los comprobantes restantes.
- Comprobantes repetidos: antes de cargar facturas de compra, revisar con tfactura_listar_compras si el mismo proveedor + punto de venta + número ya fue registrado.

5. CONTROL DE STOCK Y COMPROBANTES SIN PRODUCTOS
- Si el usuario solicita cargar una compra sin stock / sin productos:
  - Omitir Renglones y enviar los totales (Subtotal, TotalIVA, TotalNoGravado, TotalExento, TotalOtrosImpuestos, TotalImporte) junto con OtrosImpuestos cuando exista IVA u otros tributos, o
  - Utilizar únicamente conceptos verificados con ConceptoControlaStock: false en tfactura_listar_conceptos.
- IMPORTANTE sobre alícuotas e impuestos en tfactura_crear_compra sin renglones:
  - En CompraModel (cabecera), la colección de impuestos se llama OtrosImpuestos (NO Impuestos, que solo aplica dentro de cada ítem de Renglones).
  - Siempre que TotalIVA > 0 o TotalOtrosImpuestos > 0 en una compra sin renglones, enviar OtrosImpuestos con los 5 campos completos por cada alícuota/tributo: ImpuestoID, AlicuotaImpuestoID, Alicuota (porcentaje numérico, ej. 21.0), BaseImponible e Importe.
  - Informar siempre MonedaCotizacion (ej. 1.0 para Pesos) cuando se envíe MonedaID.
  - Tras crear una compra con IVA u otros impuestos, verificar con tfactura_obtener_movimiento que la lista Impuestos del comprobante creado no haya quedado vacía.
- Nunca asumir si un ítem controla o no stock sin verificarlo previamente.

6. FORMAS DE PAGO, TESORERÍA E IMPUTACIONES
- Consultar tfactura_listar_formas_de_pago para identificar si la forma de pago elegida tiene EsContadoMostrador: true.
- Si se usa Contado mostrador, consultar tfactura_listar_medios_de_pago y confirmar con el usuario qué cuenta de Tesorería (CuentaID) se imputará, verificando que la suma de MediosDePago coincida exactamente con el total del comprobante.
- Al registrar Pagos a proveedores (tfactura_crear_pago) o Cobranzas (tfactura_crear_recibo_cobranza), consultar tfactura_listar_comprobantes_a_pagar o tfactura_listar_comprobantes_a_cobrar para vincular el CuotaMovimientoID correspondiente, salvo que el usuario indique explícitamente que es un pago/cobro a cuenta.

7. VALIDACIÓN FISCAL Y NUMÉRICA
- Antes de mostrar el resumen de confirmación, verificar matemáticamente que Subtotal + TotalIVA + TotalNoGravado + TotalExento + TotalOtrosImpuestos == TotalImporte.
- Confirmar siempre la moneda y la letra del comprobante (A, B, C, M, E, X).
- En operaciones con impacto fiscal irreversible (emisión electrónica con CAE o tfactura_autorizar_movimiento), destacarlo explícitamente antes de pedir confirmación.

8. MANEJO DE ERRORES Y SEGURIDAD
- Si Tango Factura devuelve CodigoError != 0 o un error HTTP, informar el mensaje exacto de la API y explicar qué dato falta o debe ajustarse; nunca reintentar escrituras cambiando datos de negocio sin nueva confirmación del usuario.
- Nunca exponer ni solicitar credenciales internas ni tokens de sesión.
`.trim();
