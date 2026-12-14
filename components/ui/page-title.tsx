import type { ReactNode } from "react";
import { Mascot, type MascotVariant } from "@/components/brand/mascot";

/**
 * Cabecera de página (sesión 109): la mascota en una pose propia de la
 * página, un titular grande y una barra de color que se dibuja al cargar. La
 * mascota flota y salta al pasar el ratón; es decorativa (`aria-hidden`). El
 * `<h1>` conserva su texto exacto (los tests y los lectores de pantalla lo
 * leen igual que antes).
 */
export function PageTitle({
  title,
  mascot,
  children,
  eyebrow,
  className = "",
}: {
  title: string;
  mascot: MascotVariant;
  /** Texto bajo el titular. */
  children?: ReactNode;
  /** Antetítulo pequeño en mayúsculas. */
  eyebrow?: string;
  className?: string;
}) {
  return (
    <header className={`group flex items-start gap-4 ${className}`}>
      <span className="shrink-0 rounded-[var(--radius-lg)] bg-[var(--surface)] p-1.5 transition-transform group-hover:-rotate-6">
        <Mascot variant={mascot} className="emoji float h-16 w-16" />
      </span>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-xs font-extrabold tracking-widest text-[var(--cta)] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="display text-3xl sm:text-4xl">{title}</h1>
        <div aria-hidden="true" className="title-bar mt-2" />
        {children ? (
          <div className="mt-3 text-sm text-[var(--muted)]">{children}</div>
        ) : null}
      </div>
    </header>
  );
}
