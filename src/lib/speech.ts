/** The answer as it should be read aloud: without citations, code and Markdown signs. */
export function speakableText(markdown: string): string {
  return markdown
    .replace(/(```|~~~)[\s\S]*?(\1|$)/g, "\n")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // links and images: their text
    .replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "") // [1], [2, 3]
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}[-:| \t]*$/gm, "") // table and section lines
    .replace(/^[ \t]*(?:#{1,6}|>|[-*+])[ \t]+/gm, "")
    .replace(/[ \t]*\|[ \t]*/g, ", ")
    .replace(/^, |, $/gm, "")
    .replace(/[*_`~]{1,3}(\S(?:[^*`~]*?\S)?)[*_`~]{1,3}/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** Short pieces that end at a sentence if possible: browsers stop in the middle of long texts. */
export function speechPieces(text: string, max = 180): string[] {
  const pieces: string[] = [];
  for (const line of text.split("\n")) {
    let piece = "";
    for (const sentence of line.match(/[^.!?។]+[.!?។]*\s*|[.!?។]+\s*/g) ?? []) {
      if (piece && piece.length + sentence.length > max) {
        pieces.push(piece.trim());
        piece = "";
      }
      piece += sentence;
      while (piece.length > max) {
        const space = piece.lastIndexOf(" ", max);
        const end = space > 0 ? space : max;
        pieces.push(piece.slice(0, end).trim());
        piece = piece.slice(end);
      }
    }
    if (piece.trim()) pieces.push(piece.trim());
  }
  return pieces.filter((piece) => /[\p{L}\p{N}]/u.test(piece));
}

/** The language to read a text in; "" leaves it to the browser. */
export function speechLanguage(text: string): string {
  const khmer = text.match(/\p{Script=Khmer}/gu)?.length ?? 0;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  if (khmer > latin) return "km-KH";
  return latin > text.replace(/\P{L}/gu, "").length / 2 ? "en-US" : "";
}
