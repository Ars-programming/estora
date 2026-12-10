import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "light" | "outline-light" | "text";
export type ButtonSize = "md" | "lg" | "sm";

const base =
  "group/button relative inline-flex items-center justify-center gap-3 whitespace-nowrap font-sans font-semibold uppercase tracking-[0.16em] transition-[background-color,color,border-color,transform] duration-500 ease-[var(--ease-premium)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-ivory hover:bg-bronze-deep border border-ink hover:border-bronze-deep",
  secondary: "border border-ink text-ink hover:bg-ink hover:text-ivory",
  light: "bg-ivory text-ink hover:bg-paper border border-ivory",
  "outline-light": "border border-ivory/70 text-ivory hover:bg-ivory hover:text-ink",
  text: "text-ink px-0! py-0! min-h-0! tracking-[0.18em] hover:text-bronze-deep",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-4 text-label",
  md: "min-h-12 px-6 text-caption",
  lg: "min-h-14 px-8 text-caption",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(base, variants[variant], sizes[size], className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  children,
  ...props
}: CommonProps & ComponentProps<"button">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...props
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
