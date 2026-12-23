/** How the message was understood: as a correct, complete sentence, or the words searched for. */
export default function RewrittenQuestion({
  question,
  query,
}: {
  question: string | null;
  query: string | null;
}) {
  if (!question && !query) return null;
  return (
    <p className="text-sm leading-6 text-ink-3 [overflow-wrap:anywhere]">
      {question ? `Understood as: ${question}` : `Searched for: ${query}`}
    </p>
  );
}
