import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

/** Tarjeta blanca con sombra suave sobre el fondo azulado (sesión 101). */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)]",
        className
      )}
      {...props}
    />
  );
}
