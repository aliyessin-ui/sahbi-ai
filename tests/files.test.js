"use strict";
const assert = require("node:assert");
const zlib = require("node:zlib");
const F = require("../public/files.js");
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log(`ok ${passed} - ${name}`); }
const inflate = { raw: async (b) => zlib.inflateRawSync(b), zlib: async (b) => zlib.inflateSync(b) };
(async () => {
  // DOCX round-trip (generated fixture, stored zip)
  const docx = F.makeDocx("Hello Sahbi\nSecond line — café");
  ok("docx is a zip", docx[0] === 0x50 && docx[1] === 0x4b);
  const dt = await F.extractText("a.docx", docx, inflate);
  ok("docx extraction", dt.text.includes("Hello Sahbi") && dt.text.includes("Second line"));
  // DOCX with deflated entries (like real Word): rebuild via zlib deflate in zip manually
  const xlsx = F.makeXlsx("| Name | Score |\n|---|---|\n| Ali | 9 |\n| Sara | 10 |");
  ok("xlsx is a zip", xlsx[0] === 0x50 && xlsx[1] === 0x4b);
  const xt = await F.extractText("a.xlsx", xlsx, inflate);
  ok("xlsx extraction from markdown table", xt.text.includes("Ali\t9") && xt.text.includes("Sara\t10"));
  const xt2 = await F.extractText("b.xlsx", F.makeXlsx("one,two\n3,4"), inflate);
  ok("xlsx extraction csv lines", xt2.text.includes("one\ttwo"));
  // sharedStrings xlsx fixture
  const ssXlsx = F.zipWrite([
    { name: "xl/sharedStrings.xml", data: Buffer.from('<sst><si><t>Shared</t></si><si><t>Value</t></si></sst>') },
    { name: "xl/worksheets/sheet1.xml", data: Buffer.from('<worksheet><sheetData><row><c t="s"><v>0</v></c><c t="s"><v>1</v></c></row></sheetData></worksheet>') },
  ]);
  const st = await F.extractText("c.xlsx", ssXlsx, inflate);
  ok("xlsx sharedStrings", st.text.includes("Shared\tValue"));
  // PDF generation + extraction round-trip
  const pdf = F.makePdf("Hello PDF world\nSecond page line");
  ok("pdf header", Buffer.from(pdf).toString("latin1").startsWith("%PDF-1.4"));
  ok("pdf xref/eof", Buffer.from(pdf).toString("latin1").includes("%%EOF"));
  const pt = await F.extractText("a.pdf", pdf, inflate);
  ok("pdf text extraction", pt.text.includes("Hello PDF world"));
  // FlateDecode PDF fixture
  const content = "BT (Compressed hello) Tj ET";
  const comp = zlib.deflateSync(Buffer.from(content));
  const pdf2 = Buffer.concat([Buffer.from("%PDF-1.4\n1 0 obj<</Length " + comp.length + "/Filter/FlateDecode>>stream\n"), comp, Buffer.from("\nendstream endobj\n%%EOF")]);
  const pt2 = await F.extractText("b.pdf", new Uint8Array(pdf2), inflate);
  ok("pdf flate extraction", pt2.text.includes("Compressed hello"));
  // plain text + errors
  ok("txt extraction", (await F.extractText("a.txt", Buffer.from("hi"), inflate)).text === "hi");
  await assert.rejects(() => F.extractText("a.exe", Buffer.from("x"), inflate), /Unsupported/); passed++; console.log(`ok ${passed} - unsupported type error`);
  await assert.rejects(() => F.extractText("a.pdf", Buffer.from("%PDF-1.4 no streams"), inflate), /No extractable text/); passed++; console.log(`ok ${passed} - scanned pdf honest error`);
  // Decompression caps: declared-oversize entry rejected before inflate.
  const bigZip = F.zipWrite([{ name: "word/document.xml", data: Buffer.alloc(1024, 65) }]);
  const patched = Buffer.from(bigZip);
  const cenAt = patched.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  patched.writeUInt32LE(50 * 1024 * 1024, cenAt + 24); // declared uncompressed size
  await assert.rejects(() => F.zipRead(new Uint8Array(patched), inflate.raw), /too large/);
  passed++; console.log(`ok ${passed} - zip entry declared-size cap`);
  // Inflate that returns oversize data is rejected even if header lied small.
  const deflated = Buffer.from(bigZip);
  deflated.writeUInt16LE(8, 8); // local header method
  deflated.writeUInt16LE(8, cenAt + 10); // central header method
  await assert.rejects(() => F.zipRead(new Uint8Array(deflated), async () => new Uint8Array(F.MAX_ENTRY_BYTES + 1)), /too large/);
  passed++; console.log(`ok ${passed} - zip inflated-size cap`);
  // Entry-count cap.
  const many = F.zipWrite(Array.from({ length: F.MAX_ZIP_ENTRIES + 1 }, (_, i) => ({ name: "f" + i + ".txt", data: Buffer.from("x") })));
  await assert.rejects(() => F.zipRead(many, inflate.raw), /too many parts/);
  passed++; console.log(`ok ${passed} - zip entry-count cap`);
  // Arabic PDF: text path refuses honestly; browser canvas path embeds
  // rendered pages via makeImagePdf (never a file of "?").
  assert.throws(() => F.makePdf("سلام عليكم"), /DOCX/);
  passed++; console.log(`ok ${passed} - arabic text-pdf refused honestly`);
  ok("needsImagePdf detects Arabic", F.needsImagePdf("سلام عليكم") === true && F.needsImagePdf("Hello — world…") === false);
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
  const imgPdf = Buffer.from(F.makeImagePdf([{ jpeg: fakeJpeg, width: 1240, height: 1754 }, { jpeg: fakeJpeg, width: 1240, height: 1754 }]));
  const imgText = imgPdf.toString("latin1");
  ok("image pdf structure", imgText.startsWith("%PDF-1.4") && imgText.includes("/DCTDecode") && imgText.includes("/Count 2") && imgText.includes("%%EOF"));
  // xref offsets point at their objects (byte-accurate with binary data).
  const xrefAt = Number(imgText.match(/startxref\n(\d+)/)[1]);
  ok("image pdf xref offset", imgText.slice(xrefAt, xrefAt + 4) === "xref");
  const firstOffset = Number(imgText.slice(xrefAt).split("\n")[3].slice(0, 10));
  ok("image pdf object offset", imgText.slice(firstOffset, firstOffset + 7) === "1 0 obj");
  assert.throws(() => F.makeImagePdf([]), /No pages/);
  passed++; console.log(`ok ${passed} - image pdf empty rejected`);
  ok("pdf latin punctuation mapped", Buffer.from(F.makePdf("a — b…")).toString("latin1").includes("a - b..."));
  console.log(`\n${passed} assertions passed`);
})().catch((e) => { console.error(e); process.exit(1); });
