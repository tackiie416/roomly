import { Icon } from "@/components/ui/icon";
import { expressInterest, retractInterest } from "@/app/actions/interests";
import type { InterestState } from "@/lib/services/interests";
import { Button } from "@/components/ui/button";

/**
 * Botones de «Me interesa» (Fase 5.1). Formularios normales (sin JavaScript)
 * con las Server Actions de app/actions/interests.ts; solo envían el id de la
 * otra persona y a qué página volver.
 *
 * Sesión 115: aspecto de app social. «Me interesa» y «Hacer match» son el
 * botón principal con corazón y sonido; «Retirar» es secundario; cada estado
 * lleva su etiqueta visual. Mismos textos, formularios y acciones.
 */
export function InterestActions({
  targetId,
  name,
  state,
  back,
  page,
}: {
  targetId: string;
  name: string;
  state: InterestState | undefined;
  back: "explorar" | "matches" | "perfil";
  page?: number;
}) {
  const hidden = (
    <>
      <input type="hidden" name="targetId" value={targetId} />
      <input type="hidden" name="volver" value={back} />
      {page && page > 1 ? (
        <input type="hidden" name="pagina" value={String(page)} />
      ) : null}
    </>
  );

  if (state === "matched") {
    return (
      <p
        className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f6ec] px-3.5 py-2 text-sm font-semibold text-[#14532d]"
        data-testid="interest-state"
      >
        <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
        Tenéis un match
      </p>
    );
  }
  if (state === "sent") {
    return (
      <form action={retractInterest} className="flex flex-wrap items-center gap-3">
        {hidden}
        <span
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 py-2 text-sm font-semibold text-[var(--accent)]"
          data-testid="interest-state"
        >
          <Icon name="heart" className="h-4 w-4" />
          Le has enviado «Me interesa»
        </span>
        <Button type="submit" variant="ghost" className="px-4">
          Retirar<span className="sr-only"> el interés en {name}</span>
        </Button>
      </form>
    );
  }
  return (
    <form action={expressInterest} className="flex flex-wrap items-center gap-3">
      {hidden}
      {state === "received" ? (
        <span
          className="inline-flex items-center gap-1.5 rounded-full bg-[#fdece6] px-3.5 py-2 text-sm font-semibold text-[#7c2d12]"
          data-testid="interest-state"
        >
          <Icon name="sparkles" className="h-4 w-4" />
          Te ha mostrado interés
        </span>
      ) : null}
      <Button type="submit" data-sfx="click" className="shine heart-btn px-5 py-3">
        <Icon name="heart" className="heart-icon h-4 w-4" />
        {state === "received" ? "Hacer match" : "Me interesa"}
        <span className="sr-only"> ({name})</span>
      </Button>
    </form>
  );
}
