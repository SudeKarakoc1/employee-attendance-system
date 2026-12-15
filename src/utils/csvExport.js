// Sahip: Öğrenci 3
// CSV üretimi: saf JS, Türkçe Excel uyumlu (ayraç ';', ondalık ',').
const SEPARATOR = ';';
const LINE_END = '\r\n';
// Formül enjeksiyonu: =, +, -, @, sekme veya CR ile başlayan metinler.
const FORMULA_START = /^[=+\-@\t\r]/;
// Tırnak gerektiren karakterler.
const NEEDS_QUOTE = /[;"\n\r]/;

// Tek hücreyi CSV metnine çevirir.
function formatCell(value) {
  if (typeof value === 'number') {
    // Sonlu sayı: 2 ondalık, ondalık ayırıcı virgül; aksi halde boş.
    return Number.isFinite(value) ? value.toFixed(2).replace('.', ',') : '';
  }
  let text = value === null || value === undefined ? '' : String(value);
  // Tek başına '-' (ör. oran yok) korunur; diğer riskli başlangıçlara ' eklenir.
  if (text !== '-' && FORMULA_START.test(text)) text = `'${text}`;
  if (NEEDS_QUOTE.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

// Başlık ve satırlardan CSV metni üretir (BOM eklemez; indirirken bileşen ekler).
export function buildCsv(headers, rows) {
  const lines = [headers, ...rows].map((cells) => cells.map(formatCell).join(SEPARATOR));
  return lines.join(LINE_END);
}
