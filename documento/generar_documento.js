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
  tinta: "13293D",
  azul: "336791",
  niebla: "EEF3F8",
  grafito: "2E3338",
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

const F = { titulo: "Bahnschrift SemiBold", tituloLigero: "Bahnschrift", texto: "Cambria", codigo: "Consolas" };

const PAGINA = { ancho: 11906, alto: 16838, margenLateral: 1247, margenVertical: 1418 };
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

function titulo(nivel, texto, primeroDeCapitulo) {
  const niveles = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
  return new Paragraph({
    heading: niveles[nivel],
    pageBreakBefore: nivel === 1 && primeroDeCapitulo,
    children: [new TextRun(texto)],
  });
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

function caja(hijos, { colorBorde, fondo, grosor = 24 }) {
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
        margins: { top: 150, bottom: 110, left: 260, right: 220 },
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
    children: [new TextRun({ text: tituloBloque, font: F.titulo, size: 22, color: C.ocreOscuro })],
  })];
  for (const l of lineas) {
    const m = l.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
    if (!m) continue;
    hijos.push(new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({ text: m[1] + "  ", font: F.titulo, size: 19, color: COLOR_ETIQUETA[m[1]] || C.tinta }),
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
    children: [new TextRun({ text: tituloBloque, font: F.titulo, size: 21, color: C.tinta })],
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
    "var", "new", "return", "while", "if", "int", "null", "get", "set"]),
};
const TIPOS = new Set(["Task", "List", "Cliente", "NpgsqlConnection", "NpgsqlCommand", "GestorClientesBD"]);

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

function bloqueCodigo(lineas, lenguaje) {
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
      ? [new TextRun({ text: " ", font: F.codigo, size: 17 })]
      : tokens(linea, lenguaje).map(([t, color, cursiva, negrita]) => new TextRun({
        text: t, font: F.codigo, size: 17, color: color || C.grafito, italics: !!cursiva, bold: !!negrita,
      }));
    hijos.push(new Paragraph({ spacing: { before: 0, after: 0, line: 250, lineRule: LineRuleType.AUTO }, children: runs }));
  }
  return [caja(hijos, { colorBorde: "9DB3C8", fondo: C.codigoFondo, grosor: 16 }), espacio()];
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
          ? [new TextRun({ text: celda, font: F.titulo, size: 18, color: "FFFFFF" })]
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
        new TextRun({ text: `Figura ${contadorFiguras}. `, font: F.titulo, size: 17, color: C.tinta }),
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
  return bloqueCodigo(lineas, "csharp");
}

// ---------- Conversión del Markdown ----------

function convertir(md) {
  const lineas = md.replace(/\r/g, "").split("\n");
  const bloques = [];
  let i = 0;
  let primerH1 = true;
  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,3}) (.+)$/))) {
      const nivel = m[1].length;
      bloques.push(titulo(nivel, m[2], nivel === 1));
      if (nivel === 1) primerH1 = false;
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
  return bloques;
}

// ---------- Portada ----------

function portada() {
  const etapas = [
    ["1", "Servidor", "Aiven for PostgreSQL"],
    ["2", "Cliente", "DBeaver Community"],
    ["3", "Base de datos", "GClientesJRR"],
    ["4", "Aplicación", "GestionClientesJRR"],
  ];
  const anchoEtapa = Math.floor(ANCHO_UTIL / 4);
  const anchosEtapas = [anchoEtapa, anchoEtapa, anchoEtapa, ANCHO_UTIL - 3 * anchoEtapa];
  const n = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const recorrido = new Table({
    width: { size: ANCHO_UTIL, type: WidthType.DXA },
    columnWidths: anchosEtapas,
    layout: TableLayoutType.FIXED,
    borders: { top: n, bottom: n, left: n, right: n, insideHorizontal: n, insideVertical: n },
    rows: [new TableRow({
      children: etapas.map(([num, nombre, detalle], k) => new TableCell({
        width: { size: anchosEtapas[k], type: WidthType.DXA },
        margins: { top: 160, bottom: 0, left: 40, right: 240 },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 24, color: k === 3 ? C.tinta : C.azul },
          bottom: n, left: n,
          right: { style: BorderStyle.SINGLE, size: 24, color: "FFFFFF" },
        },
        children: [
          new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: num, font: F.titulo, size: 40, color: C.azul })] }),
          new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: nombre, font: F.titulo, size: 22, color: C.tinta })] }),
          new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: detalle, font: F.texto, size: 18, color: C.gris })] }),
        ],
      })),
    })],
  });

  return [
    new Paragraph({
      spacing: { before: 0, after: 120 },
      children: [new TextRun({ text: "2º DAM", font: F.titulo, size: 22, color: C.azul })],
    }),
    new Paragraph({
      spacing: { after: 0 },
      children: [new TextRun({ text: "Desarrollo de Interfaces", font: F.tituloLigero, size: 22, color: C.tinta })],
    }),
    new Paragraph({
      spacing: { before: 2400, after: 120 },
      children: [new TextRun({ text: "Práctica 3", font: F.titulo, size: 32, color: C.azul })],
    }),
    new Paragraph({
      spacing: { before: 0, after: 280, line: 240, lineRule: LineRuleType.AUTO },
      children: [new TextRun({ text: "Documentación técnica", font: F.titulo, size: 88, color: C.tinta })],
    }),
    new Paragraph({
      spacing: { before: 0, after: 1200, line: 320, lineRule: LineRuleType.AUTO },
      children: [new TextRun({
        text: "Instalación, configuración y prueba de un servidor de bases de datos PostgreSQL remoto en Aiven",
        font: F.texto, size: 30, color: "4A5563",
      })],
    }),
    recorrido,
    new Paragraph({
      spacing: { before: 2200, after: 60 },
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: C.linea, space: 14 } },
      children: [new TextRun({ text: "Realizado por", font: F.tituloLigero, size: 18, color: C.gris })],
    }),
    new Paragraph({
      spacing: { after: 0 },
      children: [new TextRun({ text: AUTOR, font: F.titulo, size: 32, color: C.tinta })],
    }),
  ];
}

// ---------- Documento ----------

function cabecera() {
  return new Header({
    children: [new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: ANCHO_UTIL }],
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.linea, space: 6 } },
      children: [
        new TextRun({ text: "Práctica 3: Documentación técnica", font: F.tituloLigero, size: 17, color: C.gris }),
        new TextRun({ text: "\t" + AUTOR, font: F.tituloLigero, size: 17, color: C.gris }),
      ],
    })],
  });
}

function pie() {
  return new Footer({
    children: [new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: ANCHO_UTIL }],
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.linea, space: 6 } },
      children: [
        new TextRun({ text: "PostgreSQL en Aiven: instalación, configuración y prueba", font: F.tituloLigero, size: 17, color: C.gris }),
        new TextRun({ children: ["\tPágina ", PageNumber.CURRENT, " de ", PageNumber.TOTAL_PAGES], font: F.tituloLigero, size: 17, color: C.gris }),
      ],
    })],
  });
}

function indice() {
  return [
    new Paragraph({
      spacing: { before: 0, after: 360 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.azul, space: 8 } },
      children: [new TextRun({ text: "Índice", font: F.titulo, size: 44, color: C.tinta })],
    }),
    new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-2" }),
  ];
}

function main() {
  const md = fs.readFileSync(path.join(__dirname, "contenido.md"), "utf8");
  const cuerpo = convertir(md);

  const doc = new Document({
    creator: AUTOR,
    title: "Práctica 3: Documentación técnica",
    description: "Instalación, configuración y prueba de un servidor PostgreSQL remoto en Aiven",
    features: { updateFields: true },
    styles: {
      default: {
        document: {
          run: { font: F.texto, size: 21, color: C.grafito },
          paragraph: { spacing: { after: 140, line: 300, lineRule: LineRuleType.AUTO } },
        },
        heading1: {
          run: { font: F.titulo, size: 44, color: C.tinta, bold: false },
          paragraph: {
            spacing: { before: 0, after: 360 },
            keepNext: true,
            outlineLevel: 0,
            border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.azul, space: 8 } },
          },
        },
        heading2: {
          run: { font: F.titulo, size: 30, color: C.azul, bold: false },
          paragraph: { spacing: { before: 420, after: 160 }, keepNext: true, outlineLevel: 1 },
        },
        heading3: {
          run: { font: F.titulo, size: 24, color: C.tinta, bold: false },
          paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 2 },
        },
      },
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
            level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
            style: { run: { font: F.texto, color: C.azul }, paragraph: { indent: { left: 380, hanging: 240 } } },
          }],
        },
        {
          reference: "numerada",
          levels: [{
            level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
            style: { run: { font: F.titulo, color: C.azul }, paragraph: { indent: { left: 400, hanging: 320 } } },
          }],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGINA.ancho, height: PAGINA.alto },
            margin: { top: PAGINA.margenVertical, bottom: PAGINA.margenVertical, left: PAGINA.margenLateral, right: PAGINA.margenLateral },
          },
        },
        children: portada(),
      },
      {
        properties: {
          page: {
            size: { width: PAGINA.ancho, height: PAGINA.alto },
            margin: {
              top: PAGINA.margenVertical, bottom: PAGINA.margenVertical,
              left: PAGINA.margenLateral, right: PAGINA.margenLateral, header: 709, footer: 709,
            },
          },
        },
        headers: { default: cabecera() },
        footers: { default: pie() },
        children: [...indice(), ...cuerpo],
      },
    ],
  });

  return Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(SALIDA, buf);
    console.log(`Generado ${SALIDA} (${contadorFiguras} figuras)`);
  });
}

main();
