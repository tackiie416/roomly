/**
 * «Roomy», la mascota de Roomly (sesión 103): una casa con cara. Las ventanas
 * son los ojos y el tejado, el flequillo. Dibujo propio en SVG, sin imágenes
 * externas. Siempre decorativa (`aria-hidden`): el texto de al lado dice lo
 * que hace falta.
 *
 * Variantes: `wave` saluda, `key` lleva la llave del piso, `heart` es un
 * match, `chat` habla y `study` estudia (el test). Sesión 108: `search`
 * busca con lupa, `sleep` duerme (sin resultados), `camera` hace fotos
 * (perfil), `shield` protege (seguridad) y `box` lleva una caja (tus datos).
 */
export type MascotVariant =
  | "plain"
  | "wave"
  | "key"
  | "heart"
  | "chat"
  | "study"
  | "search"
  | "sleep"
  | "camera"
  | "shield"
  | "box";

const INK = "var(--brand-dark)";
const BODY = "var(--accent)";
const LIME = "var(--highlight)";
const CORAL = "#ff6b4a";

export function Mascot({
  variant = "plain",
  className = "h-24 w-24",
}: {
  variant?: MascotVariant;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 120"
      className={className}
      data-mascot={variant}
    >
      <ellipse cx="60" cy="112" rx="30" ry="5" fill={INK} opacity="0.12" />

      {variant === "wave" && (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M24 82 Q12 72 10 58" />
          <path d="M96 82 Q110 70 108 54" />
          <circle cx="10" cy="55" r="4" fill={INK} />
          <circle cx="108" cy="51" r="4" fill={INK} />
        </g>
      )}

      {/* Cuerpo y tejado */}
      <rect x="24" y="48" width="72" height="60" rx="16" fill={BODY} />
      <path
        d="M14 56 L56 20 a6 6 0 0 1 8 0 L106 56 a5 5 0 0 1 -6 8 L60 30 L20 64 a5 5 0 0 1 -6 -8Z"
        fill={INK}
      />
      <rect x="80" y="26" width="10" height="20" rx="3" fill={INK} />

      {/* Ojos (ventanas); dormida, cerrados */}
      {variant === "sleep" ? (
        <g stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M39 74 Q47 80 55 74" />
          <path d="M65 74 Q73 80 81 74" />
        </g>
      ) : (
        <>
          <circle cx="47" cy="72" r="10" fill="#fff" />
          <circle cx="73" cy="72" r="10" fill="#fff" />
          <circle cx="49" cy="74" r="5" fill={INK} />
          <circle cx="75" cy="74" r="5" fill={INK} />
          <circle cx="51" cy="71.5" r="1.8" fill="#fff" />
          <circle cx="77" cy="71.5" r="1.8" fill="#fff" />
        </>
      )}

      {/* Mejillas y sonrisa */}
      <ellipse cx="36" cy="87" rx="5" ry="3" fill={CORAL} opacity="0.75" />
      <ellipse cx="84" cy="87" rx="5" ry="3" fill={CORAL} opacity="0.75" />
      <path
        d="M51 88 Q60 97 69 88"
        stroke={INK}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />

      {variant === "key" && (
        <g transform="rotate(-25 100 86)">
          <circle cx="100" cy="86" r="8" fill="none" stroke={LIME} strokeWidth="5" />
          <path
            d="M100 94 V114 M100 104 h6 M100 110 h5"
            stroke={LIME}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="100" cy="86" r="8" fill="none" stroke={INK} strokeWidth="1.5" />
        </g>
      )}

      {variant === "heart" && (
        <path
          d="M98 8 c-6 -7 -17 -3 -15 6 c1 6 9 11 15 16 c6 -5 14 -10 15 -16 c2 -9 -9 -13 -15 -6Z"
          fill={CORAL}
          stroke={INK}
          strokeWidth="2"
        />
      )}

      {variant === "chat" && (
        <g>
          <path
            d="M82 2 h30 a6 6 0 0 1 6 6 v14 a6 6 0 0 1 -6 6 h-18 l-8 7 v-7 h-4 a6 6 0 0 1 -6 -6 v-14 a6 6 0 0 1 6 -6Z"
            fill={LIME}
            stroke={INK}
            strokeWidth="2"
          />
          <circle cx="89" cy="15" r="2.5" fill={INK} />
          <circle cx="97" cy="15" r="2.5" fill={INK} />
          <circle cx="105" cy="15" r="2.5" fill={INK} />
        </g>
      )}

      {variant === "study" && (
        <g>
          <rect
            x="40"
            y="96"
            width="40"
            height="16"
            rx="3"
            fill={LIME}
            stroke={INK}
            strokeWidth="2"
          />
          <path d="M60 96 V112" stroke={INK} strokeWidth="2" />
          <path d="M96 40 l14 -14" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
          <path d="M108 24 l4 -4 l2 2 l-4 4Z" fill={INK} />
        </g>
      )}

      {variant === "search" && (
        <g>
          <path d="M106 96 L117 110" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <circle
            cx="98"
            cy="86"
            r="13"
            fill="#fff"
            fillOpacity="0.7"
            stroke={INK}
            strokeWidth="5"
          />
          <path
            d="M91 81 a8 8 0 0 1 8 -4"
            stroke={LIME}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {variant === "sleep" && (
        <g fill={INK} fontWeight="800" fontFamily="system-ui, sans-serif">
          <text x="92" y="22" fontSize="14">
            z
          </text>
          <text x="102" y="12" fontSize="18">
            Z
          </text>
        </g>
      )}

      {variant === "camera" && (
        <g>
          <rect x="84" y="80" width="32" height="22" rx="5" fill={INK} />
          <rect x="90" y="76" width="10" height="6" rx="2" fill={INK} />
          <circle cx="100" cy="91" r="7" fill={LIME} stroke="#fff" strokeWidth="2" />
          <circle cx="110" cy="84" r="1.8" fill={CORAL} />
        </g>
      )}

      {variant === "shield" && (
        <g>
          <path
            d="M100 70 l15 5 v11 c0 10 -6 16 -15 20 c-9 -4 -15 -10 -15 -20 v-11z"
            fill={LIME}
            stroke={INK}
            strokeWidth="3"
          />
          <path
            d="M93 88 l5 5 l9 -10"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      )}

      {variant === "box" && (
        <g>
          <rect
            x="82"
            y="84"
            width="32"
            height="24"
            rx="3"
            fill="#f2b36b"
            stroke={INK}
            strokeWidth="3"
          />
          <path d="M98 84 V108" stroke={INK} strokeWidth="3" />
          <path d="M82 92 H114" stroke={INK} strokeWidth="2" opacity="0.4" />
        </g>
      )}
    </svg>
  );
}
