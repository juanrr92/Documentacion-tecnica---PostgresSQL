// Genera Practica3_Documentacion_Tecnica_JRR.docx a partir de contenido.md
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, ImageRun, Header, Footer, PageNumber, TableOfContents,
  ExternalHyperlink, LevelFormat, TabStopType, VerticalAlign, TableLayoutType, LineRuleType,
} = require("docx");

const RAIZ = path.resolve(__dirname, "..");
const CAPTURAS = path.join(RAIZ, "capturas");
const SALIDA = path.join(__dirname, "Practica3_Documentacion_Tecnica_JRR.docx");

const AUTOR = "Juan Antonio Ruiz Ramírez";

const C = {
  tinta: "0E2033",
  azul: "2F5D8A",
  niebla: "EEF3F8",
  grafito: "2A3138",
  gris: "5B6570",
  linea: "D5DDE5",
  ocre: "B7791F",
  ocreOscuro: "7A4F10",
  ocreFondo: "FBF6EC",
  rojo: "A23B2A",
  verde: "2F7A52",
  codigoFondo: "F4F6F9",
  cadena: "9C4221",
  comentario: "5E7D55",
  tipo: "2B7A78",
};

const F = { titulo: "IBM Plex Sans", tituloLigero: "IBM Plex Sans", texto: "IBM Plex Serif", codigo: "IBM Plex Mono" };

const PAGINA = { ancho: 11906, alto: 16838, margenLateral: 1304, margenVertical: 1361 };
const ANCHO_UTIL = PAGINA.ancho - 2 * PAGINA.margenLateral;

// ---------- Texto en línea ----------

function trocearUrls(texto, base, salida) {
  const re = /https?:\/\/[^\s)]+/g;
  let ultimo = 0, m;
  while ((m = re.exec(texto))) {
    let url = m[0];
    let sobrante = "";
    while (/[.,;:]$/.test(url)) { sobrante = url.slice(-1) + sobrante; url = url.slice(0, -1); }
    if (m.index > ultimo) salida.push(new TextRun({ ...base, text: texto.slice(ultimo, m.index) }));
    salida.push(new ExternalHyperlink({
      link: url,
      children: [new TextRun({ ...base, text: url, style: "Hyperlink" })],
    }));
    if (sobrante) salida.push(new TextRun({ ...base, text: sobrante }));
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) salida.push(new TextRun({ ...base, text: texto.slice(ultimo) }));
}

function enLinea(texto, base = {}, opciones = {}) {
  const salida = [];
  const tamCodigo = opciones.tamCodigo || 18;
  let negrita = false, cursiva = false, buffer = "";
  const volcar = () => {
    if (!buffer) return;
    trocearUrls(buffer, { ...base, bold: negrita || base.bold, italics: cursiva || base.italics }, salida);
    buffer = "";
  };
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (ch === "`") {
      const fin = texto.indexOf("`", i + 1);
      volcar();
      salida.push(new TextRun({
        text: texto.slice(i + 1, fin),
        font: F.codigo,
        size: tamCodigo,
        color: base.color && base.color !== C.grafito ? base.color : "1F3B57",
        bold: negrita || base.bold,
        shading: opciones.sinFondoCodigo ? undefined : { type: ShadingType.CLEAR, fill: C.niebla, color: "auto" },
      }));
      i = fin;
    } else if (ch === "*" && texto[i + 1] === "*") {
      volcar(); negrita = !negrita; i++;
    } else if (ch === "*") {
      volcar(); cursiva = !cursiva;
    } else {
      buffer += ch;
    }
  }
  volcar();
  return salida;
}

// ---------- Bloques ----------

let contadorFiguras = 0;
let contadorListas = 0;

function titulo(nivel, texto) {
  const niveles = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
  return new Paragraph({ heading: niveles[nivel], children: [new TextRun(texto)] });
}

function parrafo(texto) {
  return new Paragraph({ children: enLinea(texto) });
}

function lista(items, numerada) {
  contadorListas++;
  return items.map((t) => new Paragraph({
    numbering: { reference: numerada ? "numerada" : "vineta", level: 0, instance: contadorListas },
    spacing: { after: 80 },
    children: enLinea(t),
  }));
}

function sinBordes() {
  const n = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return { top: n, bottom: n, left: n, right: n };
}

function caja(hijos, { colorBorde, fondo, grosor = 24, margenes = { top: 150, bottom: 110, left: 260, right: 220 } }) {
  const n = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return new Table({
    width: { size: ANCHO_UTIL, type: WidthType.DXA },
    columnWidths: [ANCHO_UTIL],
    layout: TableLayoutType.FIXED,
    borders: { top: n, bottom: n, left: n, right: n, insideHorizontal: n, insideVertical: n },
    rows: [new TableRow({
      children: [new TableCell({
        width: { size: ANCHO_UTIL, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: fondo, color: "auto" },
        margins: margenes,
        borders: { top: n, bottom: n, right: n, left: { style: BorderStyle.SINGLE, size: grosor, color: colorBorde } },
        children: hijos,
      })],
    })],
  });
}

function espacio(after = 160) {
  return new Paragraph({ spacing: { before: 0, after }, children: [] });
}

const COLOR_ETIQUETA = { Error: C.rojo, "Síntoma": C.rojo, Causa: C.tinta, "Solución": C.verde };

function bloqueProblema(tituloBloque, lineas) {
  const hijos = [new Paragraph({
    spacing: { after: 100 },
    keepNext: true,
    children: [new TextRun({ text: tituloBloque, font: F.titulo, size: 22, color: C.ocreOscuro, bold: true })],
  })];
  for (const l of lineas) {
    const m = l.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
    if (!m) continue;
    hijos.push(new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({ text: m[1] + "  ", font: F.titulo, size: 19, color: COLOR_ETIQUETA[m[1]] || C.tinta, bold: true }),
        ...enLinea(m[2], {}, { tamCodigo: 17 }),
      ],
    }));
  }
  return [caja(hijos, { colorBorde: C.ocre, fondo: C.ocreFondo }), espacio()];
}

function bloqueNota(tituloBloque, lineas) {
  const hijos = [new Paragraph({
    spacing: { after: 80 },
    keepNext: true,
    children: [new TextRun({ text: tituloBloque, font: F.titulo, size: 21, color: C.tinta, bold: true })],
  })];
  for (const l of lineas) {
    if (l.trim()) hijos.push(new Paragraph({ spacing: { after: 60 }, children: enLinea(l) }));
  }
  return [caja(hijos, { colorBorde: C.azul, fondo: C.niebla }), espacio()];
}

// ---------- Resaltado de código ----------

const PALABRAS = {
  sql: new Set(["CREATE", "DATABASE", "TABLE", "PRIMARY", "KEY", "CHECK", "NOT", "NULL", "INSERT", "INTO",
    "VALUES", "SELECT", "FROM", "WHERE", "ORDER", "BY", "UPDATE", "SET", "DELETE", "CHAR", "VARCHAR"]),
  csharp: new Set(["using", "namespace", "public", "private", "const", "string", "class", "async", "await",
    "var", "new", "return", "while", "if", "int", "null", "get", "set", "value"]),
};
const TIPOS = new Set(["Task", "List", "Cliente", "NpgsqlConnection", "NpgsqlCommand", "NpgsqlDataReader", "GestorClientesBD"]);

function tokens(linea, lenguaje) {
  const res = [];
  if (lenguaje === "xml") {
    const re = /(<\/?[\w.]+|\/?>)|("[^"]*")|([\w]+(?==))|([^<>"=]+|=)/g;
    let m;
    while ((m = re.exec(linea))) {
      if (m[1]) res.push([m[0], C.azul]);
      else if (m[2]) res.push([m[0], C.cadena]);
      else if (m[3]) res.push([m[0], C.tipo]);
      else res.push([m[0], null]);
    }
    return res;
  }
  const comentario = lenguaje === "sql" ? "--" : "//";
  let i = 0;
  while (i < linea.length) {
    const resto = linea.slice(i);
    if (resto.startsWith(comentario)) { res.push([resto, C.comentario, true]); break; }
    const cadena = lenguaje === "sql"
      ? resto.match(/^'(?:[^']|'')*'/)
      : resto.match(/^\$?"(?:\\.|[^"\\])*"/);
    if (cadena) { res.push([cadena[0], C.cadena]); i += cadena[0].length; continue; }
    const palabra = resto.match(/^[A-Za-z_][\w]*/);
    if (palabra) {
      const w = palabra[0];
      if (PALABRAS[lenguaje] && PALABRAS[lenguaje].has(w)) res.push([w, C.azul, false, true]);
      else if (lenguaje === "csharp" && TIPOS.has(w)) res.push([w, C.tipo]);
      else res.push([w, null]);
      i += w.length; continue;
    }
    res.push([linea[i], null]); i++;
  }
  return res;
}

const NOMBRE_LENGUAJE = { sql: "SQL", csharp: "C#", xml: "XML" };

function bloqueCodigo(lineas, lenguaje, tam = 17) {
  const hijos = [];
  if (NOMBRE_LENGUAJE[lenguaje]) {
    hijos.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { after: 20 },
      children: [new TextRun({ text: NOMBRE_LENGUAJE[lenguaje], font: F.tituloLigero, size: 15, color: "8A96A3" })],
    }));
  }
  for (const linea of lineas) {
    const runs = linea.length === 0
      ? [new TextRun({ text: " ", font: F.codigo, size: tam })]
      : tokens(linea, lenguaje).map(([t, color, cursiva, negrita]) => new TextRun({
        text: t, font: F.codigo, size: tam, color: color || C.grafito, italics: !!cursiva, bold: !!negrita,
      }));
    hijos.push(new Paragraph({ spacing: { before: 0, after: 0, line: 250, lineRule: LineRuleType.AUTO }, children: runs }));
  }
  const margenes = tam < 17 ? { top: 150, bottom: 110, left: 160, right: 80 } : undefined;
  return [caja(hijos, { colorBorde: "9DB3C8", fondo: C.codigoFondo, grosor: 16, margenes }), espacio()];
}

// ---------- Tablas ----------

function anchosColumnas(filas) {
  const n = filas[0].length;
  const TWIPS_CARACTER_CODIGO = 98;
  const TWIPS_CARACTER_TEXTO = 92;
  const RELLENO = 300;
  const minimos = Array.from({ length: n }, (_, c) => Math.max(...filas.map((f, r) => {
    const celda = f[c] || "";
    const codigo = (celda.match(/`[^`]+`/g) || []).map((t) => t.slice(1, -1).split(" "))
      .flat().reduce((m, t) => Math.max(m, t.length), 0);
    const palabra = celda.replace(/`[^`]+`/g, "").replace(/\*/g, "").split(/\s+/)
      .reduce((m, t) => Math.max(m, t.length), 0);
    const factor = r === 0 ? 1.05 : 1;
    return Math.max(codigo * TWIPS_CARACTER_CODIGO, palabra * TWIPS_CARACTER_TEXTO * factor) + RELLENO;
  })));
  const pesos = Array.from({ length: n }, (_, c) =>
    Math.max(...filas.map((f) => (f[c] || "").replace(/[`*]/g, "").length)));
  const libre = Math.max(0, ANCHO_UTIL - minimos.reduce((a, b) => a + b, 0));
  const totalPeso = pesos.reduce((a, b) => a + b, 0);
  const anchos = minimos.map((m, c) => Math.round(m + (libre * pesos[c]) / totalPeso));
  anchos[n - 1] += ANCHO_UTIL - anchos.reduce((a, b) => a + b, 0);
  return anchos;
}

function tabla(lineas) {
  const filas = lineas
    .filter((l, i) => i !== 1)
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const anchos = anchosColumnas(filas);
  const n = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const filasTabla = filas.map((f, r) => new TableRow({
    tableHeader: r === 0,
    cantSplit: true,
    children: f.map((celda, c) => new TableCell({
      width: { size: anchos[c], type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 90, bottom: 90, left: 130, right: 130 },
      shading: r === 0
        ? { type: ShadingType.CLEAR, fill: C.tinta, color: "auto" }
        : (r % 2 === 0 ? { type: ShadingType.CLEAR, fill: "F7F9FB", color: "auto" } : undefined),
      children: [new Paragraph({
        spacing: { before: 0, after: 0, line: 264, lineRule: LineRuleType.AUTO },
        children: r === 0
          ? [new TextRun({ text: celda, font: F.titulo, size: 18, color: "FFFFFF", bold: true })]
          : enLinea(celda, { size: 19 }, { tamCodigo: 17 }),
      })],
    })),
  }));
  return [new Table({
    width: { size: ANCHO_UTIL, type: WidthType.DXA },
    columnWidths: anchos,
    layout: TableLayoutType.FIXED,
    borders: {
      top: n, left: n, right: n, insideVertical: n,
      bottom: { style: BorderStyle.SINGLE, size: 8, color: C.tinta },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: C.linea },
    },
    rows: filasTabla,
  }), espacio(200)];
}

// ---------- Figuras ----------

function tamanoPng(buffer) {
  return { ancho: buffer.readUInt32BE(16), alto: buffer.readUInt32BE(20) };
}

function figura(archivo, pie) {
  const datos = fs.readFileSync(path.join(CAPTURAS, archivo));
  const { ancho, alto } = tamanoPng(datos);
  const maxAncho = Math.round((ANCHO_UTIL / 15) * 0.96);
  const maxAlto = 350;
  let w = Math.min(maxAncho, ancho * (ancho < 450 ? 0.8 : 0.52));
  let h = (alto * w) / ancho;
  if (h > maxAlto) { w = (w * maxAlto) / h; h = maxAlto; }
  contadorFiguras++;
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 80, line: 240, lineRule: LineRuleType.AUTO },
      children: [new ImageRun({ type: "png", data: datos, transformation: { width: Math.round(w), height: Math.round(h) } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 280 },
      children: [
        new TextRun({ text: `Figura ${contadorFiguras}. `, font: F.titulo, size: 17, color: C.tinta, bold: true }),
        new TextRun({ text: pie, font: F.texto, size: 18, italics: true, color: C.gris }),
      ],
    }),
  ];
}

// ---------- Anexo de código ----------

function codigoArchivo(ruta) {
  const texto = fs.readFileSync(path.join(RAIZ, ruta), "utf8").replace(/\r/g, "");
  const lineas = texto.split("\n")
    .filter((l) => !/^\s*\/\/ (Sustituir TU_CONTRASEÑA|\(no subirla)/.test(l))
    .map((l) => l.replace("TU_CONTRASEÑA", "********"));
  while (lineas.length && lineas[lineas.length - 1] === "") lineas.pop();
  // El anexo va a 7 pt para que las líneas más largas (unos 105 caracteres) no se partan
  return bloqueCodigo(lineas, "csharp", 14);
}

// ---------- Conversión del Markdown ----------

function convertir(md) {
  const lineas = md.replace(/\r/g, "").split("\n");
  const secciones = [];
  let bloques = [];
  let i = 0;
  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,3}) (.+)$/))) {
      const nivel = m[1].length;
      if (nivel === 1) { bloques = []; secciones.push({ nombre: m[2], bloques }); }
      bloques.push(titulo(nivel, m[2]));
      i++;
    } else if (l.startsWith("```")) {
      const lenguaje = l.slice(3).trim();
      const codigo = [];
      i++;
      while (!lineas[i].startsWith("```")) codigo.push(lineas[i++]);
      i++;
      bloques.push(...bloqueCodigo(codigo, lenguaje));
    } else if ((m = l.match(/^:::(problema|nota) (.+)$/))) {
      const contenido = [];
      i++;
      while (lineas[i] !== ":::") contenido.push(lineas[i++]);
      i++;
      bloques.push(...(m[1] === "problema" ? bloqueProblema(m[2], contenido) : bloqueNota(m[2], contenido)));
    } else if ((m = l.match(/^\[FIG (\S+) \| (.+)\]$/))) {
      bloques.push(...figura(m[1], m[2]));
      i++;
    } else if ((m = l.match(/^\[CODIGO (.+)\]$/))) {
      bloques.push(...codigoArchivo(m[1]));
      i++;
    } else if (l.startsWith("|")) {
      const t = [];
      while (i < lineas.length && lineas[i].startsWith("|")) t.push(lineas[i++]);
      bloques.push(...tabla(t));
    } else if (/^- /.test(l)) {
      const items = [];
      while (i < lineas.length && /^- /.test(lineas[i])) items.push(lineas[i++].slice(2));
      bloques.push(...lista(items, false), espacio(80));
    } else if (/^\d+\. /.test(l)) {
      const items = [];
      while (i < lineas.length && /^\d+\. /.test(lineas[i])) items.push(lineas[i++].replace(/^\d+\. /, ""));
      bloques.push(...lista(items, true), espacio(80));
    } else {
      const partes = [];
      while (i < lineas.length && lineas[i].trim() && !/^(#|```|:::|\[FIG|\[CODIGO|\||- |\d+\. )/.test(lineas[i])) {
        partes.push(lineas[i++].trim());
      }
      bloques.push(parrafo(partes.join(" ")));
    }
  }
  return secciones;
}


// ---------- Portada ----------

function portada() {
  // Portada diseñada en portada.html y exportada a imagen (portada.png) a tamaño A4.
  const datos = fs.readFileSync(path.join(__dirname, "portada.png"));
  return [new Paragraph({
    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
    children: [new ImageRun({ type: "png", data: datos, transformation: { width: 793, height: 1121 } })],
  })];
}

// ---------- Cabeceras y pies ----------

const ASIGNATURA = "Desarrollo de Interfaces";

// Google Docs no respeta el tabulador derecho en cabeceras y pies: se maquetan con una tabla de dos columnas.
function filaDosLados(izquierda, derecha, borde) {
  const n = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const linea = { style: BorderStyle.SINGLE, size: 4, color: C.linea };
  const mitad = Math.round(ANCHO_UTIL * 0.62);
  const anchos = [mitad, ANCHO_UTIL - mitad];
  const celda = (runs, k) => new TableCell({
    width: { size: anchos[k], type: WidthType.DXA },
    margins: { top: borde === "arriba" ? 90 : 0, bottom: borde === "abajo" ? 90 : 0, left: 0, right: 0 },
    verticalAlign: VerticalAlign.BOTTOM,
    borders: { top: borde === "arriba" ? linea : n, bottom: borde === "abajo" ? linea : n, left: n, right: n },
    children: [new Paragraph({
      alignment: k === 0 ? AlignmentType.LEFT : AlignmentType.RIGHT,
      spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
      children: runs,
    })],
  });
  return new Table({
    width: { size: ANCHO_UTIL, type: WidthType.DXA },
    columnWidths: anchos,
    layout: TableLayoutType.FIXED,
    borders: { top: n, bottom: n, left: n, right: n, insideHorizontal: n, insideVertical: n },
    rows: [new TableRow({ children: [celda(izquierda, 0), celda(derecha, 1)] })],
  });
}

function cabecera(nombreSeccion) {
  return new Header({
    children: [
      filaDosLados(
        [new TextRun({ text: nombreSeccion, font: F.tituloLigero, size: 16, color: C.tinta, bold: true })],
        [new TextRun({ text: ASIGNATURA, font: F.tituloLigero, size: 16, color: C.gris })],
        "abajo",
      ),
      new Paragraph({ spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: "", size: 8 })] }),
    ],
  });
}

function pie() {
  return new Footer({
    children: [
      filaDosLados(
        [new TextRun({ text: AUTOR, font: F.tituloLigero, size: 16, color: C.gris })],
        [new TextRun({ children: [PageNumber.CURRENT], font: F.tituloLigero, size: 18, color: C.tinta, bold: true })],
        "arriba",
      ),
      new Paragraph({ spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, children: [new TextRun({ text: "", size: 8 })] }),
    ],
  });
}

// ---------- Índice ----------

function entradasIndice(md) {
  // Páginas calculadas en una pasada previa (INDICE_JSON); el índice se puede actualizar después.
  let paginas = {};
  if (process.env.INDICE_JSON && fs.existsSync(process.env.INDICE_JSON)) {
    paginas = JSON.parse(fs.readFileSync(process.env.INDICE_JSON, "utf8"));
  }
  return md.split("\n")
    .map((l) => l.match(/^(#{1,2}) (.+)$/))
    .filter(Boolean)
    .map((m) => ({ title: m[2], level: m[1].length, page: paginas[m[2]] }));
}

function indice(md) {
  return [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Índice")] }),
    new TableOfContents("Índice", {
      hyperlink: true,
      headingStyleRange: "1-2",
      cachedEntries: entradasIndice(md),
      beginDirty: false,
    }),
  ];
}

// ---------- Documento ----------

function propiedadesPagina() {
  return {
    page: {
      size: { width: PAGINA.ancho, height: PAGINA.alto },
      margin: {
        top: PAGINA.margenVertical, bottom: PAGINA.margenVertical,
        left: PAGINA.margenLateral, right: PAGINA.margenLateral, header: 680, footer: 680,
      },
    },
  };
}

function main() {
  const md = fs.readFileSync(path.join(__dirname, "contenido.md"), "utf8");
  const secciones = convertir(md);

  const doc = new Document({
    creator: AUTOR,
    title: "Práctica 3: Documentación técnica",
    description: "Instalación, configuración y prueba de un servidor PostgreSQL remoto en Aiven",
    styles: {
      default: {
        document: {
          run: { font: F.texto, size: 20, color: C.grafito },
          paragraph: { spacing: { after: 150, line: 312, lineRule: LineRuleType.AUTO } },
        },
        title: {
          run: { font: F.titulo, size: 48, color: C.tinta, bold: true },
          paragraph: {
            spacing: { before: 0, after: 400 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.azul, space: 10 } },
          },
        },
        heading1: {
          run: { font: F.titulo, size: 40, color: "FFFFFF", bold: true },
          paragraph: {
            spacing: { before: 0, after: 420, line: 276, lineRule: LineRuleType.AUTO },
            keepNext: true,
            outlineLevel: 0,
            shading: { type: ShadingType.CLEAR, fill: C.tinta, color: "auto" },
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: C.tinta, space: 18 },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: C.tinta, space: 18 },
              left: { style: BorderStyle.SINGLE, size: 4, color: C.tinta, space: 14 },
              right: { style: BorderStyle.SINGLE, size: 4, color: C.tinta, space: 14 },
            },
            indent: { left: 300, right: 300 },
          },
        },
        heading2: {
          run: { font: F.titulo, size: 29, color: C.azul, bold: true },
          paragraph: { spacing: { before: 440, after: 160 }, keepNext: true, outlineLevel: 1 },
        },
        heading3: {
          run: { font: F.titulo, size: 23, color: C.tinta, bold: true },
          paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 2 },
        },
      },
      paragraphStyles: [
        {
          id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: F.titulo, size: 22, color: C.tinta, bold: true },
          paragraph: { spacing: { before: 160, after: 40 } },
        },
        {
          id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: F.texto, size: 20, color: C.grafito },
          paragraph: { spacing: { before: 0, after: 30 }, indent: { left: 360 } },
        },
      ],
      characterStyles: [{
        id: "Hyperlink",
        name: "Hyperlink",
        run: { color: C.azul, underline: { type: "single", color: "9DB3C8" } },
      }],
    },
    numbering: {
      config: [
        {
          reference: "vineta",
          levels: [{
            level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
            style: { run: { font: F.texto, color: C.azul }, paragraph: { indent: { left: 380, hanging: 240 } } },
          }],
        },
        {
          reference: "numerada",
          levels: [{
            level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
            style: { run: { font: F.titulo, color: C.azul, bold: true }, paragraph: { indent: { left: 400, hanging: 320 } } },
          }],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGINA.ancho, height: PAGINA.alto },
            margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 },
          },
        },
        children: portada(),
      },
      {
        properties: propiedadesPagina(),
        headers: { default: cabecera("Índice") },
        footers: { default: pie() },
        children: indice(md),
      },
      ...secciones.map((s) => ({
        properties: propiedadesPagina(),
        headers: { default: cabecera(s.nombre) },
        footers: { default: pie() },
        children: s.bloques,
      })),
    ],
  });

  return Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(SALIDA, buf);
    console.log(`Generado ${SALIDA} (${contadorFiguras} figuras, ${secciones.length} secciones)`);
  });
}

main();
