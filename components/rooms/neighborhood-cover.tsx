/**
 * Portada generada por código para una habitación sin fotos (sesión 111).
 *
 * Roomly no usa fotos de bancos de imágenes: las únicas fotos son las que sube
 * cada persona a su anuncio. Cuando no hay ninguna, en lugar de un hueco va
 * este plano abstracto de calles (una cuadrícula en diagonal con manzanas de
 * esquinas cortadas y un marcador), con un color que sale del nombre del
 * barrio: el mismo barrio se ve siempre igual. Es decorativo (`aria-hidden`):
 * el barrio y la ciudad ya aparecen como texto en la tarjeta.
 */

const PALETTES: [string, string, string][] = [
  ["#efe8fd", "#d9c9fb", "#6b2bd9"],
  ["#fdece6", "#f9cdbd", "#c23812"],
  ["#eef8d6", "#d8ef9c", "#4d6b0a"],
  ["#e5f2fb", "#bfdcf3", "#1f5f8b"],
  ["#fbeaf3", "#f2c6dc", "#9b2465"],
];

function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

export function NeighborhoodCover({
  name,
  className = "",
}: {
  /** Barrio (o ciudad): solo decide el color y el ángulo del plano. */
  name: string;
  className?: string;
}) {
  const seed = hash(name || "roomly");
  const [light, mid, ink] = PALETTES[seed % PALETTES.length];
  const angle = 38 + (seed % 14);
  const id = `nc-${seed.toString(36)}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      data-cover="neighborhood"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        {/* Manzanas con chaflán, repetidas en una cuadrícula. */}
        <pattern
          id={`${id}-blocks`}
          width="56"
          height="56"
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${angle})`}
        >
          <path d="M10 4h36l6 6v36l-6 6H10l-6-6V10Z" fill="#ffffff" fillOpacity="0.55" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-bg)`} />
      <rect width="400" height="300" fill={`url(#${id}-blocks)`} />
      {/* Una avenida en diagonal y otra recta, como en un plano. */}
      <path
        d={`M-20 ${240 - (seed % 60)} L420 ${60 + (seed % 50)}`}
        stroke="#ffffff"
        strokeWidth="14"
        strokeOpacity="0.9"
      />
      <path d="M0 150 H400" stroke="#ffffff" strokeWidth="8" strokeOpacity="0.7" />
      {/* Marcador del barrio. */}
      <g transform="translate(200 140)">
        <ellipse cx="0" cy="34" rx="16" ry="5" fill={ink} fillOpacity="0.18" />
        <path d="M0 32s-22-20-22-36a22 22 0 0 1 44 0c0 16-22 36-22 36Z" fill={ink} />
        <circle cx="0" cy="-4" r="8" fill="#ffffff" />
      </g>
    </svg>
  );
}
