import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { Mascot, type MascotVariant } from "@/components/brand/mascot";

/**
 * Kit visual de las pantallas sociales (sesión 115): avatar, anillo de
 * compatibilidad, chips, encabezado de sección y estado vacío. Solo
 * presentación: reciben datos ya filtrados por los servicios (CandidateDTO y
 * compañía) y no consultan nada. Todo funciona sin JavaScript; las
 * animaciones van bajo `html.js` (app/globals.css, «Sesión 115»).
 */

/* ---------------------------------------------------------------- Avatar */

const AVATAR_GRADIENTS = [
  "from-[#6b2bd9] to-[#a77bf3]",
  "from-[#c23812] to-[#f08a5d]",
  "from-[#1f5f8b] to-[#5aa9e6]",
  "from-[#9b2465] to-[#e46aa6]",
  "from-[#3f6212] to-[#84cc16]",
  "from-[#7c2d12] to-[#f59e0b]",
];

function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? "?";
  const second = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return (first + second).toUpperCase();
}

/**
 * Avatar con iniciales y un degradado que sale del id (estable para cada
 * persona). Nunca una foto inventada: la app no tiene fotos de perfil (M3).
 * Decorativo: el nombre siempre va al lado como texto.
 */
export function Avatar({
  seed,
  name,
  size = "md",
}: {
  seed: string;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const gradient = AVATAR_GRADIENTS[hash(seed) % AVATAR_GRADIENTS.length];
  const box =
    size === "lg"
      ? "h-20 w-20 text-2xl rounded-[28px]"
      : size === "sm"
        ? "h-10 w-10 text-sm rounded-2xl"
        : "h-14 w-14 text-lg rounded-[20px]";
  return (
    <span
      aria-hidden="true"
      data-avatar
      className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br font-bold tracking-tight text-white shadow-[0_8px_20px_-8px_rgb(23_20_42/0.45)] ring-2 ring-white ${gradient} ${box}`}
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------ Compatibilidad */

/** Banda de color según el porcentaje: alto, medio o bajo. */
export function scoreTone(score: number): "high" | "mid" | "low" {
  return score >= 75 ? "high" : score >= 50 ? "mid" : "low";
}

const TONE_STROKE = {
  high: "var(--success)",
  mid: "var(--accent)",
  low: "var(--cta)",
} as const;

/**
 * Anillo de compatibilidad: el porcentaje dentro y el arco proporcional. El
 * texto «N%» se lee tal cual (los lectores de pantalla oyen «N% de
 * compatibilidad»); el SVG es decorativo. El arco se dibuja al entrar
 * (`.compat-arc`, bajo html.js).
 */
export function CompatRing({ score, size = 72 }: { score: number; size?: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, score));
  const tone = scoreTone(value);
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      data-testid="compat-ring"
      data-tone={tone}
    >
      <svg aria-hidden="true" viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke="var(--surface)"
          strokeWidth="7"
        />
        <circle
          className="compat-arc"
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={TONE_STROKE[tone]}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          style={{ ["--c" as string]: `${c}` }}
        />
      </svg>
      <span className="relative text-center leading-none">
        <span
          className={`block font-extrabold tracking-tight ${value >= 100 ? "text-base" : "text-lg"}`}
        >
          {value}%
        </span>
        <span className="sr-only"> de compatibilidad</span>
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------- Chips */

const CHIP_TONES = {
  neutral: "bg-[var(--surface)] text-[var(--foreground)]",
  good: "bg-[#e7f6ec] text-[#14532d]",
  warn: "bg-[#fdece6] text-[#7c2d12]",
} as const;

export function Chip({
  icon,
  children,
  tone = "neutral",
}: {
  icon?: IconName;
  children: ReactNode;
  tone?: keyof typeof CHIP_TONES;
}) {
  return (
    <span
      className={`chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${CHIP_TONES[tone]}`}
    >
      {icon ? <Icon name={icon} className="h-4 w-4 shrink-0" /> : null}
      <span>{children}</span>
    </span>
  );
}

/**
 * Lista de chips con un título accesible (el título se ve pequeño, en
 * mayúsculas, como etiqueta de grupo).
 */
export function ChipGroup({
  title,
  items,
  icon,
  tone,
}: {
  title: string;
  items: string[];
  icon: IconName;
  tone: keyof typeof CHIP_TONES;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-xs font-bold tracking-[0.14em] text-[var(--muted)] uppercase">
        {title}
      </h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((text) => (
          <li key={text}>
            <Chip icon={icon} tone={tone}>
              {text}
            </Chip>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------- Secciones y botones */

export function SectionHeader({
  id,
  icon,
  title,
  count,
  children,
}: {
  id: string;
  icon: IconName;
  title: string;
  count: number;
  children?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--card)] text-[var(--accent)] shadow-[var(--shadow-card)]"
      >
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <h2 id={id} className="text-xl font-bold tracking-tight">
        {title}
      </h2>
      <span
        className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-foreground)]"
        aria-label={`${count} en total`}
      >
        {count}
      </span>
      {children}
    </header>
  );
}

/** Acción secundaria con aspecto de botón (enlace). */
export const softButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-[transform,border-color,color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:scale-[0.98]";

/* ----------------------------------------------------------- Estado vacío */

export function EmptyState({
  mascot,
  title,
  children,
  action,
}: {
  mascot: MascotVariant;
  title: string;
  children: ReactNode;
  action?: { href: string; label: string; icon?: IconName };
}) {
  return (
    <div
      data-testid="empty-state"
      className="card-in flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--card)]/70 px-6 py-10 text-center"
    >
      <span className="rounded-[28px] bg-[var(--surface)] p-2">
        <Mascot variant={mascot} className="emoji float h-20 w-20" />
      </span>
      <p className="text-lg font-bold tracking-tight">{title}</p>
      <div className="max-w-sm text-[var(--muted)]">{children}</div>
      {action ? (
        <Link
          href={action.href}
          prefetch={false}
          data-sfx="click"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          {action.icon ? <Icon name={action.icon} className="h-4 w-4" /> : null}
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Aviso destacado (estado), con icono. */
export function Notice({
  icon = "sparkles",
  children,
  testId,
}: {
  icon?: IconName;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <p
      role="status"
      data-testid={testId}
      className="pop-in flex items-start gap-3 rounded-[var(--radius-lg)] bg-[var(--brand-dark)] px-5 py-4 text-sm text-white shadow-[var(--shadow-raised)]"
    >
      <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-[var(--highlight)]" />
      <span>{children}</span>
    </p>
  );
}
