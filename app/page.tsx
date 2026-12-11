import Link from "next/link";

/**
 * Portada pública. Sesión 100: se quitó el texto de relleno «Foundation —
 * Fase 1 en construcción» y se enlaza la búsqueda pública de habitaciones,
 * que existe desde la Fase 4.4 y no era accesible desde aquí. Quien ya tiene
 * sesión pasa por «Entrar» y `/login` le lleva a su destino (`/explorar` con
 * el perfil completo). El rediseño visual queda para el lote UX (UX-6).
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-65px)] max-w-2xl flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-medium">Roomly</h1>
      <p className="text-[var(--muted)]">
        Encuentra piso. Encuentra compañeros. Encaja de verdad.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
        <Link href="/login" className="underline">
          Entrar
        </Link>
        <Link href="/barcelona/habitaciones" className="underline">
          Ver habitaciones en Barcelona
        </Link>
      </div>
    </main>
  );
}
