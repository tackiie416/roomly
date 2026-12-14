/**
 * Iconos de línea propios (sesión 111). Sustituyen a los emojis del teclado:
 * mismo grosor, mismo tamaño y el color del texto (`currentColor`), así que
 * heredan el contraste del sitio donde van. Siempre decorativos
 * (`aria-hidden`): el texto que los acompaña es el que se lee.
 *
 * Trazos dibujados para Roomly sobre una rejilla de 24 px; sin dependencias.
 */

const PATHS = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  heart: (
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
  ),
  chat: (
    <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20v-3H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z" />
  ),
  home: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  spark: <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 11l5.6-1.9Z" />,
  sparkles: (
    <>
      <path d="M10 4.5 11.4 9l4.6 1.5-4.6 1.4L10 16.5 8.6 12 4 10.5 8.6 9Z" />
      <path d="M17.5 14.5 18.2 17l2.3.7-2.3.8-.7 2.5-.8-2.5-2.2-.8 2.2-.7Z" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: (
    <>
      <path d="M12 4 21 19.5H3Z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  flag: (
    <>
      <path d="M5.5 21V4" />
      <path d="M5.5 4.5h11l-2 4 2 4h-11" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 3.5c3.5 2 5 5.5 4.5 10l-2 2.5h-5l-2-2.5c-.5-4.5 1-8 4.5-10Z" />
      <circle cx="12" cy="10" r="1.6" />
      <path d="M9.5 16 7 19.5M14.5 16l2.5 3.5M12 16.5v3.5" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  euro: (
    <>
      <path d="M17.5 6.5a6.5 6.5 0 1 0 0 11" />
      <path d="M4.5 10.5h9M4.5 13.5h9" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5c3-1 5.5-.5 8 1.5v13c-2.5-2-5-2.5-8-1.5Z" />
      <path d="M20 5.5c-3-1-5.5-.5-8 1.5v13c2.5-2 5-2.5 8-1.5Z" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />,
  paw: (
    <>
      <path d="M12 12.5c-3 0-5 3-5 4.8 0 1.6 1.4 2.2 2.7 1.8 1-.3 1.6-.6 2.3-.6s1.3.3 2.3.6c1.3.4 2.7-.2 2.7-1.8 0-1.8-2-4.8-5-4.8Z" />
      <circle cx="7" cy="9.5" r="1.6" />
      <circle cx="10" cy="6" r="1.6" />
      <circle cx="14" cy="6" r="1.6" />
      <circle cx="17" cy="9.5" r="1.6" />
    </>
  ),
  sofa: (
    <>
      <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
      <path d="M3.5 11.5a1.5 1.5 0 0 1 3 0v2h11v-2a1.5 1.5 0 0 1 3 0V18h-17Z" />
      <path d="M6 18v2M18 18v2" />
    </>
  ),
  broom: (
    <>
      <path d="M19.5 4.5 12 12" />
      <path d="M12.5 11.5 15 14l-4 6.5c-2.5-.5-5-2-6.5-4.5Z" />
      <path d="M8 18.5l1.5-2.5M5.5 16l2-1.5" />
    </>
  ),
  smoke: (
    <>
      <path d="M3.5 15.5h13v3h-13Z" />
      <path d="M19 15.5v3M21 15.5v3" />
      <path d="M16.5 12.5c0-2 2-2 2-4s-1.5-2.5-1.5-4" />
    </>
  ),
  party: (
    <>
      <path d="M4 20 8.5 8l7.5 7.5Z" />
      <path d="M14 4.5v1.5M19.5 10H18M17 7l1-1M13 9.5c1-1 1.5-2.5 1-4" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="14" r="4" />
      <path d="m11 11 8.5-8.5M16.5 5.5 19 8M14 8l2 2" />
    </>
  ),
  arrowRight: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5a6 6 0 0 1 12 0" />
      <path d="M15.5 5.5a3.2 3.2 0 0 1 0 6.2M17.5 13.8a6 6 0 0 1 3.5 5.7" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.7v.5M12 17v.3" />
    </>
  ),
  wave: (
    <path d="M8 12.5V6.8a1.3 1.3 0 0 1 2.6 0v4.7-6.3a1.3 1.3 0 0 1 2.6 0v6.3-5a1.3 1.3 0 0 1 2.6 0v5.5-3a1.3 1.3 0 0 1 2.6 0v4.5c0 4-2.8 6.9-6.6 6.9-2.5 0-4-1-5.6-3.2L4.4 12.9a1.3 1.3 0 0 1 2-1.6Z" />
  ),
} as const;

export type IconName = keyof typeof PATHS;

export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-icon={name}
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
