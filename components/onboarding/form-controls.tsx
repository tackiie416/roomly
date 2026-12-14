"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Mensajes de error de un campo, enlazables con `aria-describedby`. */
export function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return (
    <p id={id} className="shake mt-1 text-sm font-semibold text-[var(--danger)]">
      {messages.join(" ")}
    </p>
  );
}

/** Error general del formulario (nunca texto de Supabase: viene de la Server Action). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="shake rounded-[var(--radius)] bg-[var(--danger)]/10 px-3 py-2 text-sm font-semibold text-[var(--danger)]"
    >
      {message}
    </p>
  );
}

/**
 * Botón de envío deshabilitado mientras la Server Action está en curso.
 * Sesión 109: destello, clic sonoro y tres puntos que saltan al guardar.
 */
export function SubmitButton({
  label,
  pendingLabel,
}: {
  label: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      data-sfx="click"
      className="shine px-6 py-3 text-base"
    >
      {pending ? (
        <>
          {pendingLabel}
          <span aria-hidden="true" className="dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </>
      ) : (
        label
      )}
    </Button>
  );
}

export const labelClass = "text-sm font-medium";
export const hintClass = "text-xs text-[var(--muted)]";
