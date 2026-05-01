// Parse Guangdong score segment (一分一段表) PDF
const fs = require('fs');
const path = require('path');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function parseScoreSegments(pdfPath, outPath, year, subjectType) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const cMapUrl = path.resolve(__dirname, 'node_modules/pdfjs-dist/cmaps').replace(/\\/g, '/') + '/';
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true, cMapUrl, cMapPacked: true }).promise;
  
  console.log(`PDF loaded: ${doc.numPages} pages`);
  
  const rows = [];
  rows.push('score,count,cumulative_count,year,subject_type,province,level');
  
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    
    const items = tc.items.filter(it => it.str.trim());
    items.sort((a, b) => {
      const yDiff = b.transform[5] - a.transform[5];
      if (Math.abs(yDiff) > 3) return yDiff;
      return a.transform[4] - b.transform[4];
    });
    
    // Group into lines
    const lines = [];
    let curY = null;
    let curLine = [];
    for (const item of items) {
      const y = Math.round(item.transform[5]);
      if (curY === null || Math.abs(curY - y) > 3) {
        if (curLine.length > 0) lines.push(curLine);
        curLine = [{ text: item.str.trim(), x: item.transform[4] }];
        curY = y;
      } else {
        curLine.push({ text: item.str.trim(), x: item.transform[4] });
      }
    }
    if (curLine.length > 0) lines.push(curLine);
    
    // Merge chars into words with gap threshold
    for (const line of lines) {
      const words = [];
      let curWord = '';
      let lastX = -1;
      for (const { text, x } of line) {
        if (lastX >= 0 && x - lastX > 10 && curWord.length > 0) {
          words.push(curWord.trim());
          curWord = text;
        } else {
          curWord += text;
        }
        lastX = x;
      }
      if (curWord.trim()) words.push(curWord.trim());
      
      const text = words.join(' ');
      
      // Skip headers
      if (text.includes('分数段') || text.includes('人数') || text.includes('累计') || text.includes('广东省') || text.includes('普通类') || text.includes('本科') || text.includes('专科')) continue;
      
      // Match: score count cumulative
      const m = text.match(/^(\d{2,3})\s+(\d+)\s+(\d+)/);
      if (m) {
        rows.push([m[1], m[2], m[3], year, subjectType, 'guangdong', '本科'].join(','));
      }
    }
  }
  
  const content = rows.join('\r\n');
  const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
  const dir = path.dirname(outPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(outPath, Buffer.concat([bom, Buffer.from(content, 'utf-8')]));
  console.log(`Extracted ${rows.length - 1} score segment rows to ${outPath}`);
}

const args = process.argv.slice(2);
parseScoreSegments(args[0], args[1], args[2], args[3]).catch(e => console.error(e));
