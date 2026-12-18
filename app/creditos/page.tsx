import type { Metadata } from "next";
import { NeighborhoodsAttribution } from "@/components/rooms/neighborhoods-attribution";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "Créditos y licencias · Roomly" };

/**
 * Créditos y licencias (sesión 115). La atribución del catálogo de barrios
 * (CC BY 4.0) estaba debajo de las tarjetas de `/explorar`; por decisión del
 * propietario vive aquí, enlazada desde el pie de todas las páginas
 * (`components/site-footer.tsx`). Sigue también junto a los formularios que
 * ofrecen el catálogo (onboarding, preferencias y habitaciones). Página
 * estática, pública y sin consultas.
 */
export default function CreditsPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10 sm:px-6">
      <PageTitle title="Créditos y licencias" mascot="study">
        De dónde salen los datos públicos que usa Roomly.
      </PageTitle>
      <section
        aria-labelledby="barrios-title"
        className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)]"
      >
        <h2 id="barrios-title" className="text-lg font-bold tracking-tight">
          Barrios de Barcelona
        </h2>
        <div className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          <NeighborhoodsAttribution />
        </div>
      </section>
    </main>
  );
}
