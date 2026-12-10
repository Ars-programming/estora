"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** "fade" lifts content; "image" performs a slow scale-down reveal. */
  variant?: "fade" | "image";
  as?: "div" | "li";
}

/** Scroll-triggered entrance animation. */
export function Reveal({ children, className, delay = 0, variant = "fade", as = "div" }: RevealProps) {
  // Reduced-motion users get opacity-only fades via <MotionConfig reducedMotion="user">.
  const Component = as === "li" ? m.li : m.div;

  const initial = variant === "image" ? { opacity: 0, scale: 1.06 } : { opacity: 0, y: 28 };
  const animate = variant === "image" ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0 };

  return (
    <Component
      data-reveal=""
      className={className}
      initial={initial}
      whileInView={animate}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: variant === "image" ? 1.4 : 0.9, ease: EASE, delay }}
    >
      {children}
    </Component>
  );
}
