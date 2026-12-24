/**
 * 100% Client-Side Office Document (DOCX, XLSX, PPTX) Readers & Writers
 * Powered by JSZip + DOMParser + Canvas/PDFDocument (zero server uploads).
 */

import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

function escapeXml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function parseXml(xmlText) {
  return new DOMParser().parseFromString(xmlText, "application/xml");
}

function columnLettersToIndex(letters = "A") {
  let idx = 0;
  for (let i = 0; i < letters.length; i += 1) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function indexToColumnLetters(idx) {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export async function extractDocxLines(arrayBuffer) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Invalid .docx archive: missing word/document.xml.");
  }
  const xmlText = await docFile.async("string");
  const doc = parseXml(xmlText);
  const paragraphs = [];
  const pNodes = Array.from(doc.getElementsByTagName("*")).filter(
    (el) => el.localName === "p"
  );
  for (const p of pNodes) {
    const textNodes = Array.from(p.getElementsByTagName("*")).filter(
      (el) => el.localName === "t" || el.localName === "tab" || el.localName === "br"
    );
    let line = "";
    for (const node of textNodes) {
      if (node.localName === "tab") line += "  ";
      else if (node.localName === "br") line += "\n";
      else line += node.textContent || "";
    }
    const trimmed = line.replace(/\s+\n/g, "\n").trim();
    if (trimmed) paragraphs.push(trimmed);
  }
  return {
    paragraphs,
    text: paragraphs.join("\n\n"),
  };
}

export async function extractXlsxRows(arrayBuffer) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const sharedStrings = [];
  const ssFile = zip.file("xl/sharedStrings.xml");
  if (ssFile) {
    const ssXml = parseXml(await ssFile.async("string"));
    const siNodes = Array.from(ssXml.getElementsByTagName("*")).filter(
      (el) => el.localName === "si"
    );
    for (const si of siNodes) {
      const tNodes = Array.from(si.getElementsByTagName("*")).filter(
        (el) => el.localName === "t"
      );
      sharedStrings.push(tNodes.map((n) => n.textContent || "").join(""));
    }
  }

  const sheetPaths = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)\.xml/i)?.[1] || 0);
      const nb = Number(b.match(/sheet(\d+)\.xml/i)?.[1] || 0);
      return na - nb;
    });

  if (sheetPaths.length === 0) {
    throw new Error("Invalid .xlsx workbook: no worksheet XML found.");
  }

  const sheets = [];
  for (let sIdx = 0; sIdx < sheetPaths.length; sIdx += 1) {
    const xml = parseXml(await zip.file(sheetPaths[sIdx]).async("string"));
    const rowNodes = Array.from(xml.getElementsByTagName("*")).filter(
      (el) => el.localName === "row"
    );
    const rows = [];
    for (const rowNode of rowNodes) {
      const rowArr = [];
      const cells = Array.from(rowNode.children).filter(
        (el) => el.localName === "c"
      );
      for (const cell of cells) {
        const ref = cell.getAttribute("r") || "";
        const colLetters = ref.replace(/\d+/g, "");
        const colIdx = colLetters ? columnLettersToIndex(colLetters) : rowArr.length;
        const type = cell.getAttribute("t") || "";

        let val = "";
        const vNode = Array.from(cell.children).find((el) => el.localName === "v");
        const isNode = Array.from(cell.children).find((el) => el.localName === "is");
        if (type === "s" && vNode) {
          val = sharedStrings[Number(vNode.textContent)] ?? "";
        } else if (type === "inlineStr" && isNode) {
          val = isNode.textContent || "";
        } else if (type === "b" && vNode) {
          val = vNode.textContent === "1" ? "TRUE" : "FALSE";
        } else if (vNode) {
          val = vNode.textContent || "";
        }
        rowArr[colIdx] = val;
      }
      if (rowArr.some((c) => c !== undefined && c !== "")) {
        for (let i = 0; i < rowArr.length; i += 1) {
          if (rowArr[i] === undefined) rowArr[i] = "";
        }
        rows.push(rowArr);
      }
    }
    sheets.push({ name: `Sheet${sIdx + 1}`, rows });
  }

  return sheets;
}

export async function extractPptxSlides(arrayBuffer) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return na - nb;
    });

  if (slidePaths.length === 0) {
    throw new Error("Invalid .pptx presentation: no slides found.");
  }

  const slides = [];
  for (let i = 0; i < slidePaths.length; i += 1) {
    const doc = parseXml(await zip.file(slidePaths[i]).async("string"));
    const pNodes = Array.from(doc.getElementsByTagName("*")).filter(
      (el) => el.localName === "p"
    );
    const lines = [];
    for (const p of pNodes) {
      const tNodes = Array.from(p.getElementsByTagName("*")).filter(
        (el) => el.localName === "t"
      );
      const line = tNodes.map((t) => t.textContent || "").join("").trim();
      if (line) lines.push(line);
    }
    slides.push({
      slideNumber: i + 1,
      title: lines[0] || `Slide ${i + 1}`,
      lines: lines.length > 0 ? lines : [`(Slide ${i + 1})`],
    });
  }
  return slides;
}

export async function buildDocxBlob(paragraphs = [], docTitle = "Document") {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  const safeParagraphs = (Array.isArray(paragraphs) && paragraphs.length > 0
    ? paragraphs
    : [docTitle]
  ).map((p) => String(p));

  const bodyXml = safeParagraphs
    .map(
      (line) => `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`
    )
    .join("\n    ");

  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>${escapeXml(docTitle)}</w:t></w:r></w:p>
    ${bodyXml}
    <w:sectPr/>
  </w:body>
</w:document>`
  );

  return zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export async function buildXlsxBlob(sheets = [{ name: "Sheet1", rows: [] }]) {
  const zip = new JSZip();
  const normalizedSheets =
    Array.isArray(sheets) && sheets.length > 0
      ? sheets
      : [{ name: "Sheet1", rows: [] }];

  const sheetOverrides = normalizedSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("\n  ");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  ${sheetOverrides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  const wbSheetsXml = normalizedSheets
    .map(
      (s, idx) =>
        `<sheet name="${escapeXml(String(s.name || `Sheet${idx + 1}`).slice(0, 31))}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join("\n    ");

  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${wbSheetsXml}
  </sheets>
</workbook>`
  );

  const wbRelsXml = normalizedSheets
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join("\n  ");

  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsXml}
</Relationships>`
  );

  normalizedSheets.forEach((sheet, idx) => {
    const rows = Array.isArray(sheet.rows) ? sheet.rows : [];
    const rowsXml = rows
      .map((row, rIdx) => {
        const rNum = rIdx + 1;
        const cellsXml = (Array.isArray(row) ? row : [row])
          .map((cellVal, cIdx) => {
            const ref = `${indexToColumnLetters(cIdx)}${rNum}`;
            const strVal = cellVal == null ? "" : String(cellVal);
            const numeric =
              strVal !== "" && /^-?\d+(\.\d+)?$/.test(strVal.trim());
            if (numeric) {
              return `<c r="${ref}"><v>${strVal.trim()}</v></c>`;
            }
            return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(strVal)}</t></is></c>`;
          })
          .join("");
        return `<row r="${rNum}">${cellsXml}</row>`;
      })
      .join("\n    ");

    zip.file(
      `xl/worksheets/sheet${idx + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    ${rowsXml}
  </sheetData>
</worksheet>`
    );
  });

  return zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

/**
 * Builds a standards-compliant 16:9 .pptx deck from rendered slide PNGs + optional notes/text.
 */
export async function buildPptxBlob(slides = []) {
  const zip = new JSZip();
  const safeSlides =
    Array.isArray(slides) && slides.length > 0
      ? slides
      : [{ pngBytes: null, text: "Empty Slide" }];

  const slideContentTypes = safeSlides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join("\n  ");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideContentTypes}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const sldIdLst = safeSlides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join("\n    ");

  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>
    ${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  const slideRels = safeSlides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join("\n  ");

  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${slideRels}
</Relationships>`
  );

  zip.file(
    "ppt/theme/theme1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SarkariFormat Theme">
  <a:themeElements>
    <a:clrScheme name="Default">
      <a:dk1><a:srgbClr val="1C1917"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="475569"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="4F46E5"/></a:accent1><a:accent2><a:srgbClr val="D97706"/></a:accent2>
      <a:accent3><a:srgbClr val="16A34A"/></a:accent3><a:accent4><a:srgbClr val="DC2626"/></a:accent4>
      <a:accent5><a:srgbClr val="7C3AED"/></a:accent5><a:accent6><a:srgbClr val="0891B2"/></a:accent6>
      <a:hlink><a:srgbClr val="4F46E5"/></a:hlink><a:folHlink><a:srgbClr val="3730A3"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Default">
      <a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Default">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`
  );

  zip.file(
    "ppt/slideMasters/slideMaster1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );
  zip.file(
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  );
  zip.file(
    "ppt/slideLayouts/slideLayout1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  );
  zip.file(
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  const slideW = 12192000;
  const slideH = 6858000;

  safeSlides.forEach((slide, idx) => {
    const num = idx + 1;
    const rels = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
    ];

    let shapesXml = "";
    if (slide.pngBytes) {
      zip.file(`ppt/media/slide${num}.png`, slide.pngBytes);
      rels.push(
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide${num}.png"/>`
      );
      const ratio =
        slide.width && slide.height ? slide.width / slide.height : 16 / 9;
      let cx = slideW;
      let cy = Math.round(cx / ratio);
      if (cy > slideH) {
        cy = slideH;
        cx = Math.round(cy * ratio);
      }
      const x = Math.round((slideW - cx) / 2);
      const y = Math.round((slideH - cy) / 2);

      shapesXml = `<p:pic>
        <p:nvPicPr><p:cNvPr id="2" name="SlideImage${num}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`;
    } else {
      shapesXml = `<p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="TextBox${num}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="600000" y="600000"/><a:ext cx="10992000" cy="5658000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1800"/><a:t>${escapeXml(slide.text || "")}</a:t></a:r></a:p></p:txBody>
      </p:sp>`;
    }

    zip.file(
      `ppt/slides/_rels/slide${num}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join("\n  ")}
</Relationships>`
    );

    zip.file(
      `ppt/slides/slide${num}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      ${shapesXml}
    </p:spTree>
  </p:cSld>
</p:sld>`
    );
  });

  return zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
}

/**
 * Renders formatted text blocks, spreadsheet rows, or slide pages onto A4/16:9 canvases
 * and exports a valid multi-page PDF Blob (supports all Unicode scripts cleanly).
 */
export async function renderStructuredContentToPdfBlob({
  title = "Converted Document",
  sections = [],
  landscape = false,
}) {
  const pageWidthPx = landscape ? 1600 : 1240;
  const pageHeightPx = landscape ? 900 : 1754;
  const marginX = 84;
  const marginTop = 88;
  const marginBottom = 80;
  const maxTextWidth = pageWidthPx - marginX * 2;
  const lineHeight = 32;

  const pdfDoc = await PDFDocument.create();

  const createCanvasPage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = pageWidthPx;
    canvas.height = pageHeightPx;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);
    return { canvas, ctx };
  };

  const commitCanvasPage = async (canvas) => {
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9)
    );
    const jpgBytes = new Uint8Array(await blob.arrayBuffer());
    const img = await pdfDoc.embedJpg(jpgBytes);
    const ptW = landscape ? 841.89 : 595.28;
    const ptH = landscape ? 473.56 : 841.89;
    const page = pdfDoc.addPage([ptW, ptH]);
    page.drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
  };

  const wrapLine = (ctx, text) => {
    const words = String(text || "").split(/\s+/);
    const wrapped = [];
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (ctx.measureText(candidate).width <= maxTextWidth) {
        current = candidate;
      } else {
        if (current) wrapped.push(current);
        current = w;
      }
    }
    if (current) wrapped.push(current);
    return wrapped.length ? wrapped : [""];
  };

  let { canvas, ctx } = createCanvasPage();
  let y = marginTop;

  // Header on page 1
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 30px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(String(title).slice(0, 75), marginX, y);
  y += 22;
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(pageWidthPx - marginX, y);
  ctx.stroke();
  y += 38;

  const ensureRoom = async (needed = lineHeight) => {
    if (y + needed > pageHeightPx - marginBottom) {
      await commitCanvasPage(canvas);
      const next = createCanvasPage();
      canvas = next.canvas;
      ctx = next.ctx;
      y = marginTop;
    }
  };

  const safeSections =
    sections.length > 0 ? sections : [{ heading: "", lines: ["(No content)"] }];

  for (let sIdx = 0; sIdx < safeSections.length; sIdx += 1) {
    const section = safeSections[sIdx];
    if (section.pageBreakBefore && sIdx > 0) {
      await commitCanvasPage(canvas);
      const next = createCanvasPage();
      canvas = next.canvas;
      ctx = next.ctx;
      y = marginTop;
    }

    if (section.heading) {
      await ensureRoom(44);
      ctx.fillStyle = "#4338CA";
      ctx.font = "bold 24px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(String(section.heading).slice(0, 85), marginX, y);
      y += 38;
    }

    if (Array.isArray(section.rows) && section.rows.length > 0) {
      const colCount = Math.max(
        1,
        Math.min(8, Math.max(...section.rows.map((r) => r.length)))
      );
      const colW = Math.floor(maxTextWidth / colCount);
      for (let rIdx = 0; rIdx < section.rows.length; rIdx += 1) {
        await ensureRoom(34);
        const row = section.rows[rIdx];
        const isHeader = rIdx === 0;
        ctx.fillStyle = isHeader ? "#EEF2FF" : rIdx % 2 === 0 ? "#ffffff" : "#F8FAFC";
        ctx.fillRect(marginX, y - 22, maxTextWidth, 30);
        ctx.strokeStyle = "#E2E8F0";
        ctx.lineWidth = 1;
        ctx.strokeRect(marginX, y - 22, maxTextWidth, 30);

        ctx.fillStyle = "#0F172A";
        ctx.font = isHeader
          ? "bold 17px system-ui, sans-serif"
          : "16px system-ui, sans-serif";
        for (let c = 0; c < colCount; c += 1) {
          const val = String(row[c] ?? "").slice(0, Math.max(8, Math.floor(colW / 10)));
          ctx.fillText(val, marginX + c * colW + 8, y);
        }
        y += 32;
      }
      y += 16;
      continue;
    }

    ctx.fillStyle = "#1E293B";
    ctx.font = "21px system-ui, -apple-system, Segoe UI, sans-serif";
    for (const rawLine of section.lines || []) {
      const wrapped = wrapLine(ctx, rawLine);
      for (const wLine of wrapped) {
        await ensureRoom(lineHeight);
        ctx.fillText(wLine, marginX, y);
        y += lineHeight;
      }
      y += 6;
    }
  }

  await commitCanvasPage(canvas);
  const outBytes = await pdfDoc.save();
  return new Blob([outBytes], { type: "application/pdf" });
}
