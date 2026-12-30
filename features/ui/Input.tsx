import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { clsx } from "clsx";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      className={clsx("sj-input", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export interface TextAreaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function TextArea({
  invalid = false,
  className,
  ...props
}: TextAreaProps) {
  return (
    <textarea
      className={clsx("sj-input", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}
