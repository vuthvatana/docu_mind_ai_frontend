type Cell = string | number | null;

/**
 * Rows as the text of a CSV file. A text that a spreadsheet would run as a formula, such as a
 * file named "=1+1.pdf", gets a ' in front so that it is only shown.
 */
export function toCsv(rows: Cell[][]): string {
  const cell = (value: Cell) => {
    let text = String(value ?? "");
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  // The mark at the start tells Excel that the file is UTF-8, for names in Khmer.
  return "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
