import type { InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  help?: string;
}

/** A labelled text input. */
export default function TextField({ id, label, help, ...props }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        className="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink shadow-card focus:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-soft"
        {...props}
      />
      {help && <p className="mt-1.5 text-xs leading-5 text-ink-3">{help}</p>}
    </div>
  );
}
