import { undoMatchAction } from "@/app/actions/interests";
import { Button } from "@/components/ui/button";

/**
 * «Deshacer match» (Fase 6), sin JavaScript: un `<details>` que explica qué
 * pasa y un formulario con la Server Action. Solo envía el id de la otra
 * persona; el servidor comprueba que el match es propio.
 */
export function UndoMatch({ targetId, name }: { targetId: string; name: string }) {
  return (
    <details className="text-sm" data-testid="undo-match">
      <summary className="inline-flex cursor-pointer items-center rounded-full px-2 py-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]">
        Deshacer match<span className="sr-only"> con {name}</span>
      </summary>
      <form
        action={undoMatchAction}
        className="mt-2 flex flex-col items-start gap-2 rounded-2xl bg-[var(--surface)] p-4"
      >
        <input type="hidden" name="targetId" value={targetId} />
        <p>
          Si deshaces el match, el chat se cierra para las dos personas: ninguna podrá
          leerlo ni escribir. Los intereses se retiran y podréis volver a enviarlos.
        </p>
        <Button type="submit" variant="secondary">
          Sí, deshacer el match<span className="sr-only"> con {name}</span>
        </Button>
      </form>
    </details>
  );
}
