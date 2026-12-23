/** Words that say nothing about what a question is looking for. */
const COMMON = new Set(
  "about and are can could did does for from give has have how into its many much not our please should show tell than that the their them there these they this was were what when where which who why will with would you your".split(
    " ",
  ),
);

export interface TextPart {
  text: string;
  match: boolean;
}

/**
 * Split a passage into parts, marking the words that the question also has. Khmer and other
 * scripts without spaces are left alone, because their words cannot be told apart here.
 */
export function markWords(passage: string, question: string): TextPart[] {
  const words = (question.toLowerCase().match(/[\p{Script=Latin}\p{N}]+/gu) ?? []).filter(
    (word) => (word.length > 2 || /\d/.test(word)) && !COMMON.has(word),
  );
  if (words.length === 0) return [{ text: passage, match: false }];
  const wanted = new Set(words);
  const parts: TextPart[] = [];
  for (const text of passage.split(/([\p{Script=Latin}\p{N}]+)/u)) {
    if (!text) continue;
    const match = wanted.has(text.toLowerCase());
    const last = parts.at(-1);
    if (last && last.match === match) last.text += text;
    else parts.push({ text, match });
  }
  return parts;
}
