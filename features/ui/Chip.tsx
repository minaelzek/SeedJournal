import type { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  children: ReactNode;
}

export function Chip({
  selected = false,
  className,
  children,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      className={clsx("sj-chip", className)}
      aria-pressed={selected}
      data-selected={selected || undefined}
      {...props}
    >
      {children}
    </button>
  );
}
