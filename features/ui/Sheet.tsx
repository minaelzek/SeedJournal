import type { HTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

export interface SheetProps extends HTMLAttributes<HTMLElement> {
  dialog?: boolean;
  children: ReactNode;
}

export function Sheet({
  dialog = false,
  className,
  children,
  ...props
}: SheetProps) {
  return (
    <section
      className={clsx("sj-sheet", dialog && "sj-sheet--dialog", className)}
      {...props}
    >
      {children}
    </section>
  );
}
