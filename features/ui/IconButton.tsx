import type { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  children: ReactNode;
}

export function IconButton({
  label,
  selected = false,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={clsx("sj-icon-btn", className)}
      aria-label={label}
      title={label}
      aria-pressed={selected || undefined}
      {...props}
    >
      {children}
    </button>
  );
}
