import type { Element } from "hast";

/** File extensions for the language names that models write after ```. */
const EXTENSIONS: Record<string, string> = {
  bash: "sh",
  c: "c",
  "c#": "cs",
  "c++": "cpp",
  cpp: "cpp",
  cs: "cs",
  csharp: "cs",
  css: "css",
  csv: "csv",
  dart: "dart",
  go: "go",
  golang: "go",
  html: "html",
  java: "java",
  javascript: "js",
  js: "js",
  json: "json",
  jsx: "jsx",
  kotlin: "kt",
  lua: "lua",
  markdown: "md",
  md: "md",
  php: "php",
  powershell: "ps1",
  ps1: "ps1",
  py: "py",
  python: "py",
  python3: "py",
  r: "r",
  rb: "rb",
  rs: "rs",
  ruby: "rb",
  rust: "rs",
  scss: "scss",
  sh: "sh",
  shell: "sh",
  sql: "sql",
  svg: "svg",
  swift: "swift",
  toml: "toml",
  ts: "ts",
  tsx: "tsx",
  typescript: "ts",
  vue: "vue",
  xml: "xml",
  yaml: "yaml",
  yml: "yml",
};

/** "python" -> "code.py". A language that is not known gives a text file. */
export function codeFileName(language: string): string {
  const name = language.toLowerCase();
  if (name === "dockerfile") return "Dockerfile";
  const extension = Object.hasOwn(EXTENSIONS, name) ? EXTENSIONS[name] : "txt";
  return `code.${extension}`;
}

/** The plain text of a code block, also when highlighting has split it into coloured parts. */
export function codeText(node: Element): string {
  return node.children
    .map((child) =>
      child.type === "text"
        ? child.value
        : child.type === "element"
          ? codeText(child)
          : "",
    )
    .join("");
}

/** Let the browser save text as a file. */
export function downloadText(text: string, fileName: string): void {
  downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), fileName);
}

/** The name in a Content-Disposition header, such as: attachment; filename*=UTF-8''a%20b.pdf */
export function headerFileName(header: unknown): string | null {
  const name = /filename\*=UTF-8''([^;]+)/i.exec(String(header ?? ""))?.[1];
  try {
    return name ? decodeURIComponent(name) : null;
  } catch {
    return null;
  }
}

/** Let the browser save a file. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Not at once: the browser may still be starting the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
