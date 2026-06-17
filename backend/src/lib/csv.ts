function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return '';

  let text = value instanceof Date ? value.toISOString() : String(value);

  const startsFormula = /^[=+@]/.test(text) || (/^-/.test(text) && Number.isNaN(Number(text)));
  if (startsFormula) text = `'${text}`;

  if (/[",\n\r]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.join(','), ...rows.map((row) => row.map(escapeCell).join(','))];
  return lines.join('\r\n');
}
