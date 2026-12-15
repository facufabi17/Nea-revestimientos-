// Script generador de documentación estática de Tango Factura Online para Vercel Serverless.
// Lee los archivos Markdown de "Tango Oficial NEA MCP/salida_tangofactura_md/",
// limpia encabezados/pies repetitivos (igual que _limpiar_markdown_doc en mcp_tfactura.py)
// y genera src/lib/tfactura/docs-data.json para importarlo estáticamente en runtime.

import fs from "node:fs";
import path from "node:path";

const SOURCE_DIR = path.resolve(
  "Tango Oficial NEA MCP",
  "salida_tangofactura_md"
);
const OUTPUT_FILE = path.resolve("src", "lib", "tfactura", "docs-data.json");

// Limpia el encabezado de navegación y pie repetitivo del HTML convertido a Markdown
function limpiarMarkdownDoc(textoOriginal) {
  // Normalizar saltos de línea para consistencia entre Windows y Linux
  let texto = textoOriginal.replace(/\r\n/g, "\n");

  let inicio = texto.indexOf("# POST");
  if (inicio === -1) {
    inicio = texto.indexOf("# GET");
  }
  if (inicio === -1) {
    inicio = texto.indexOf("# ");
  }
  if (inicio > 0) {
    texto = texto.slice(inicio);
  }

  const fin = texto.indexOf("TFactura\n\n©");
  if (fin !== -1) {
    texto = texto.slice(0, fin);
  }

  // Compactar múltiples líneas en blanco dentro de bloques de ejemplo JSON
  texto = texto.replace(/\n{3,}/g, "\n\n");
  return texto.trim();
}

function extraerSoloRequest(markdownLimpio) {
  const corte = markdownLimpio.indexOf("## Información del Response");
  if (corte !== -1) {
    return markdownLimpio.slice(0, corte).trim();
  }
  return markdownLimpio;
}

function main() {
  if (!fs.existsSync(SOURCE_DIR) || !fs.statSync(SOURCE_DIR).isDirectory()) {
    console.error(
      `No se encontró la carpeta de documentación oficial en: ${SOURCE_DIR}`
    );
    process.exit(1);
  }

  const archivos = fs
    .readdirSync(SOURCE_DIR)
    .filter((nombre) => nombre.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b, "en"));

  const mapaDocs = {};
  const regexEndpoint = /^Help_Api_(?:POST|GET)-Factura-([A-Za-z0-9_]+)\.md$/;

  for (const archivo of archivos) {
    let endpoint = null;
    const match = archivo.match(regexEndpoint);
    if (match) {
      endpoint = match[1];
    } else if (archivo === "Help_DocApi_resName_Factura.md") {
      endpoint = "IndiceGeneralFactura";
    }

    if (!endpoint) {
      continue;
    }

    const rutaCompleta = path.join(SOURCE_DIR, archivo);
    const contenidoCrudo = fs.readFileSync(rutaCompleta, "utf8");
    const documentacionCompleta = limpiarMarkdownDoc(contenidoCrudo);
    const documentacionRequest = extraerSoloRequest(documentacionCompleta);

    mapaDocs[endpoint] = {
      archivo,
      documentacionCompleta,
      documentacionRequest,
    };
  }

  const totalEndpoints = Object.keys(mapaDocs).length;
  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(mapaDocs, null, 2)}\n`, "utf8");

  const tamanoKb = (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(1);
  console.log(
    `OK: ${totalEndpoints} documentos oficiales generados en ${OUTPUT_FILE} (${tamanoKb} KB).`
  );
}

main();
