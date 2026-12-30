import type { HTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  glass?: boolean;
  quiet?: boolean;
  children: ReactNode;
}

export function Card({
  glass = false,
  quiet = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <section
      className={clsx(
        "sj-card",
        glass && "sj-card--glass",
        quiet && "sj-card--quiet",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}
