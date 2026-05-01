// Parse Guangdong admission PDF - handles per-character text extraction
const fs = require('fs');
const path = require('path');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function parsePDF(pdfPath, outPath, year, subjectType) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const cMapUrl = path.resolve(__dirname, 'node_modules/pdfjs-dist/cmaps').replace(/\\/g, '/') + '/';
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true, cMapUrl, cMapPacked: true }).promise;
  
  console.log(`PDF loaded: ${doc.numPages} pages`);
  
  const rows = [];
  rows.push('school_code,school_name,major_group_code,plan_count,submit_count,min_score,min_rank,year,subject_type,batch,province');
  
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    
    // Merge characters into text groups by Y position and X proximity
    const items = tc.items.filter(it => it.str.trim() || it.str === ' ');
    
    // Sort by Y descending (top to bottom), then X ascending
    items.sort((a, b) => {
      const yDiff = b.transform[5] - a.transform[5];
      if (Math.abs(yDiff) > 3) return yDiff;
      return a.transform[4] - b.transform[4];
    });
    
    // Group into lines by Y position
    const lines = [];
    let curY = null;
    let curLine = [];
    
    for (const item of items) {
      const y = Math.round(item.transform[5]);
      if (curY === null || Math.abs(curY - y) > 3) {
        if (curLine.length > 0) lines.push(curLine);
        curLine = [{ text: item.str, x: item.transform[4] }];
        curY = y;
      } else {
        curLine.push({ text: item.str, x: item.transform[4] });
      }
    }
    if (curLine.length > 0) lines.push(curLine);
    
    // For each line, merge adjacent characters into words
    // Then try to parse as a data row
    for (const line of lines) {
      // Merge characters that are close together into words
      const words = [];
      let curWord = '';
      let lastX = -1;
      
      for (const { text, x } of line) {
        if (lastX >= 0 && x - lastX > 15 && curWord.length > 0) {
          // Gap > 15px, new word
          words.push(curWord.trim());
          curWord = text;
        } else {
          curWord += text;
        }
        lastX = x;
      }
      if (curWord.trim()) words.push(curWord.trim());
      
      const text = words.join(' ');
      
      // Skip headers and title lines
      if (text.includes('院校代码') || text.includes('专业组代码') || text.includes('投档最低排位') || 
          text.includes('广东省') || text.includes('普通类') || text.includes('投档情况') ||
          text.includes('计划数') || text.includes('投档人数') || text.includes('投档最低分')) {
        continue;
      }
      
      // Try to match data row: school_code(5 digits) school_name group_code(2-3 digits) plan submit min_score min_rank
      const m = text.match(/^(\d{5})\s+(.+?)\s+(\d{2,3})\s+(\d+)\s+(\d+)\s+(\d+|以上)\s*(\d+|以内)?/);
      if (m) {
        const schoolCode = m[1];
        let schoolName = m[2].trim();
        const groupCode = m[3];
        const planCount = m[4];
        const submitCount = m[5];
        let minScore = m[6].replace('以上', '');
        let minRank = (m[7] || '').replace('以内', '');
        if (!minRank) minRank = '0';
        
        rows.push([schoolCode, `"${schoolName}"`, groupCode, planCount, submitCount, minScore, minRank, year, subjectType, '本科批', 'guangdong'].join(','));
        continue;
      }
      
      // Try continued row (same school, different group)
      const m2 = text.match(/^(\d{2,3})\s+(\d+)\s+(\d+)\s+(\d+|以上)\s*(\d+|以内)?/);
      if (m2 && !/^\d{5}/.test(text)) {
        const groupCode = m2[1];
        const planCount = m2[2];
        const submitCount = m2[3];
        let minScore = m2[4].replace('以上', '');
        let minRank = (m2[5] || '').replace('以内', '');
        if (!minRank) minRank = '0';
        // Use last school code
        if (rows.length > 1) {
          const lastRow = rows[rows.length - 1];
          const lastCode = lastRow.split(',')[0];
          const lastName = lastRow.split(',')[1];
          rows.push([lastCode, lastName, groupCode, planCount, submitCount, minScore, minRank, year, subjectType, '本科批', 'guangdong'].join(','));
        }
      }
    }
  }
  
  const content = rows.join('\r\n');
  const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
  const dir = path.dirname(outPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(outPath, Buffer.concat([bom, Buffer.from(content, 'utf-8')]));
  
  console.log(`Extracted ${rows.length - 1} data rows to ${outPath}`);
}

const args = process.argv.slice(2);
if (args.length < 4) {
  console.error('Usage: node parse_gd_pdf.js <pdf_path> <out_csv> <year> <subject_type>');
  process.exit(1);
}

parsePDF(args[0], args[1], args[2], args[3]).catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
