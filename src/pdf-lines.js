import { parseMoney } from './domain.js';

export function parseLines(lines) {
  const rows = [];
  for (const line of lines) {
    const match = line.trim().match(/^(\d{2})\/(\d{2})(?:\/(\d{4}|\d{2}))?\s+(.+?)\s+(-?\s*(?:R\$\s*)?[\d.]+,\d{2})\s*$/);
    if (!match) continue;
    const [,day,month,year,description,raw] = match;
    const normalized = raw.replace(/R\$|\s|\./g,'');
    try {
      const amount = parseMoney(normalized);
      const fullYear = year ? (year.length===2?'20'+year:year) : '';
      rows.push({description, amount, date:fullYear ? `${fullYear}-${month}-${day}` : '', day, month});
    } catch { /* Unsupported rows can be entered manually. */ }
  }
  return rows;
}
