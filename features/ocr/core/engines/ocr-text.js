/* Helper, not on class diagram · tidies an engine's text into the contract's shape: plain text, one printed line per line, in reading order */

/** A price at the end of a line, maybe with a VAT code after it ('1.45 A'), with the letters OCR mistakes for digits */
const PRICE_AT_END = /(^|\s)([£E]?)([0-9OoSIl]{1,4})[.,]([0-9OoSIl]{2})(\s+[A-Z*]{1,2})?$/;
const digits = (text) => text.replace(/[Oo]/g, '0').replace(/S/g, '5').replace(/[Il]/g, '1');

/**
 * Unix line ends, no blank lines, no edge spaces; spaces inside a line are kept (they separate a name from its price).
 * Code fences a model may add are dropped, and a misread price at the end of a line is mended (see tidyPrice).
 */
export function normalizeText(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*```/.test(line))
    .map((line) => tidyPrice(line.trim()))
    .filter(Boolean)
    .join('\n');
}

/**
 * OCR slips in a line's closing price only: 'I.4S' -> '1.45', '1,45' -> '1.45', 'E1.45' -> '£1.45' (Tesseract reads £ as E).
 * A price with no digit at all is left alone, and nothing else on the line is touched: reading the line is the parser's job.
 */
export function tidyPrice(line) {
  return line.replace(PRICE_AT_END, (all, before, pound, units, pence, code = '') => {
    if (!/\d/.test(units + pence)) return all;
    return `${before}${pound ? '£' : ''}${digits(units)}.${digits(pence)}${code}`;
  });
}
