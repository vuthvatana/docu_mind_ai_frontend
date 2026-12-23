import type { ReactNode } from "react";

import type { WebSource } from "../../types/agent";

interface WebCitationProps {
  number: number;
  sources: WebSource[];
  className: string;
  children: ReactNode;
}

/** A [n] citation in a web-agent answer: opens that web page in a new tab. */
export default function WebCitation({
  number,
  sources,
  className,
  children,
}: WebCitationProps) {
  return (
    <a
      href={sources.find((source) => source.index === number)?.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open web source ${number}`}
      className={className}
      // Inline, because the .markdown link styles would win over the classes.
      style={{ color: "var(--color-on-mark)", textDecoration: "none" }}
    >
      {children}
    </a>
  );
}
