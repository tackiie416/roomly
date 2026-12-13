/**
 * Logotipo de Roomly (sesión 103): «roomly.» en minúsculas, con las dos «o»
 * convertidas en los ojos de la mascota y un punto violeta al final. Los ojos
 * miran a la derecha, hacia lo que viene después.
 *
 * Accesible: el nombre real («Roomly») va en texto para lectores de pantalla;
 * el dibujo es decorativo.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <span className="sr-only">Roomly</span>
      <span
        aria-hidden="true"
        className="display inline-flex items-baseline text-[1.6rem] leading-none"
      >
        r
        <svg
          viewBox="0 0 44 22"
          className="mx-[0.02em] h-[0.72em] w-[1.44em] self-center"
          focusable="false"
        >
          <circle
            cx="11"
            cy="11"
            r="9"
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth="3.4"
          />
          <circle
            cx="33"
            cy="11"
            r="9"
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth="3.4"
          />
          <circle cx="14" cy="12" r="4" fill="currentColor" />
          <circle cx="36" cy="12" r="4" fill="currentColor" />
        </svg>
        mly<span className="text-[var(--accent)]">.</span>
      </span>
    </span>
  );
}
