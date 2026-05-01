const fs = require('fs');
const { parse } = require('csv-parse/sync');

function readCsv(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true
  });
}

module.exports = { readCsv };

