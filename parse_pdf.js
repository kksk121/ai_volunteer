const pdf = require('pdf-parse');
const fs = require('fs');
const path = require('path');

const pdfPath = process.argv[2];
const outPath = process.argv[3];

if (!pdfPath || !outPath) {
  console.error('Usage: node parse_pdf.js <pdf_path> <out_txt_path>');
  process.exit(1);
}

const buf = fs.readFileSync(pdfPath);
pdf(buf).then(d => {
  fs.writeFileSync(outPath, d.text, 'utf-8');
  console.log(`Pages: ${d.numpages}, Chars: ${d.text.length}`);
  console.log(`First 300: ${d.text.substring(0, 300)}`);
}).catch(e => console.error(e));
