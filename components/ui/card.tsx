import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

/** Tarjeta blanca con sombra suave (sesión 101); entra deslizándose (sesión 109). */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "card-in rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)]",
        className
      )}
      {...props}
    />
  );
}
