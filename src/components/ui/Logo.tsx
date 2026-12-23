/** A page with one highlighted line: the passage an answer came from. */
export default function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1d4d3a" />
      <path d="M9 10h14M9 22h8" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M9 16h14" stroke="#f8e36a" strokeWidth="5" />
    </svg>
  );
}
