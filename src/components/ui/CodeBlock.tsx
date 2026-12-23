import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import type { ComponentProps } from "react";
import type { ExtraProps } from "react-markdown";

import { codeFileName, codeText, downloadText } from "../../lib/code";
import { copyToClipboard } from "../../lib/format";

const BUTTON =
  "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-ink-2 transition-colors hover:bg-code hover:text-ink";

/** A code block in an answer, with buttons to copy it or save it as a file. */
export default function CodeBlock({
  node,
  ...props
}: ComponentProps<"pre"> & ExtraProps) {
  const [copied, setCopied] = useState(false);

  const code = node?.children[0];
  if (code?.type !== "element") return <pre {...props} />;
  const text = codeText(code);
  const classes = code.properties.className;
  const language = (Array.isArray(classes) ? classes : [])
    .map(String)
    .find((name) => name.startsWith("language-"))
    ?.slice("language-".length);
  const fileName = codeFileName(language ?? "");

  async function handleCopy() {
    if (await copyToClipboard(text.replace(/\n$/, ""))) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="code-block">
      <div className="flex items-center justify-between gap-2 border-b border-line-strong bg-code-bar py-1 pr-1.5 pl-4">
        <span className="truncate text-xs font-semibold text-ink-2">{language ?? "Code"}</span>
        <span className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={copied ? "Code copied" : "Copy code"}
            className={BUTTON}
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => downloadText(text, fileName)}
            aria-label={`Download code as ${fileName}`}
            title={`Save as ${fileName}`}
            className={BUTTON}
          >
            <Download className="size-3.5" />
            Download
          </button>
        </span>
      </div>
      <pre {...props} />
    </div>
  );
}
