import { CircleAlert, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

interface BannerProps {
  tone: "danger" | "warning";
  children: ReactNode;
}

const TONES = {
  danger: "border-transparent bg-danger-soft text-danger",
  warning: "border-transparent bg-warn-soft text-warn",
} as const;

/** A full-width notice shown under the header. */
export default function Banner({ tone, children }: BannerProps) {
  const Icon = tone === "danger" ? CircleAlert : TriangleAlert;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-2.5 border-b px-4 py-2 text-sm ${TONES[tone]}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
