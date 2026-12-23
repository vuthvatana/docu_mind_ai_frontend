const CITATION = /\[(\d+(?:\s*,\s*\d+)*)\](?!\()/g;

/** Code blocks (also one that is not closed yet) and `inline code`. */
const CODE =
  /(?:^|\n)[ \t]*(```+|~~~+)[\s\S]*?(?:\n[ \t]*\1[`~]*[ \t]*(?=\n|$)|$)|(?<!`)(`+)(?!`)[\s\S]*?[^`]\2(?!`)/g;

/**
 * Turn [1] and [2, 3] in the answer text into links that open the source. Code is left
 * alone: there, items[1] is part of the program.
 */
export function linkCitations(content: string, known: Set<number>): string {
  const link = (text: string) =>
    text.replace(CITATION, (match, group: string) => {
      const numbers = group.split(",").map((part) => Number(part.trim()));
      if (!numbers.every((number) => known.has(number))) return match;
      return numbers.map((number) => `[${number}](cite:${number})`).join("");
    });
  let result = "";
  let end = 0;
  for (const code of content.matchAll(CODE)) {
    result += link(content.slice(end, code.index)) + code[0];
    end = code.index + code[0].length;
  }
  return result + link(content.slice(end));
}
