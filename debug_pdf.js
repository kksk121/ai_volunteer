// Debug: dump raw text from PDF
const fs = require('fs');
const path = require('path');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function dumpText(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const cMapUrl = path.resolve(__dirname, 'node_modules/pdfjs-dist/cmaps').replace(/\\/g, '/') + '/';
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true, cMapUrl, cMapPacked: true }).promise;
  
  // Just dump page 1 text
  const page = await doc.getPage(1);
  const tc = await page.getTextContent();
  
  console.log(`Page 1: ${tc.items.length} items`);
  for (let i = 0; i < Math.min(30, tc.items.length); i++) {
    const item = tc.items[i];
    console.log(`  [${i}] str="${item.str}" x=${item.transform[4].toFixed(1)} y=${item.transform[5].toFixed(1)}`);
  }
}

dumpText(process.argv[2]).catch(e => console.error(e));
