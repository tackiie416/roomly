/**
 * Sonidos de la interfaz (sesión 107). Se sintetizan con Web Audio en el
 * navegador: sin archivos de audio ni sonidos de terceros. Son cortos y
 * suaves, y solo suenan tras un gesto del usuario (el navegador no deja
 * reproducir sonido antes; si lo bloquea, no pasa nada).
 *
 * Silenciar es una preferencia de cada navegador (`localStorage`, envuelto en
 * try/catch: en una ventana privada o con el almacenamiento bloqueado,
 * simplemente suena). No se guarda en el servidor ni se comparte.
 */

export type Sfx = "pop" | "click" | "success" | "match";

export const SOUND_STORAGE_KEY = "roomly:sound";
const SOUND_EVENT = "roomly:sound-change";

let context: AudioContext | null = null;

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Sin almacenamiento: la preferencia no se recuerda.
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

export function subscribeSound(callback: () => void): () => void {
  window.addEventListener(SOUND_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SOUND_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  try {
    context ??= new Ctor();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

/** Una nota con envolvente rápida (ataque corto, caída exponencial). */
function tone(
  ctx: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.12
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Notas de cada sonido: [frecuencia (Hz), retardo (s), duración (s), forma]. */
const PATTERNS: Record<Sfx, Array<[number, number, number, OscillatorType]>> = {
  // Burbuja: un salto corto hacia arriba.
  pop: [
    [520, 0, 0.09, "sine"],
    [880, 0.035, 0.1, "sine"],
  ],
  click: [[660, 0, 0.05, "triangle"]],
  // Arpegio mayor (do–mi–sol–do).
  success: [
    [523.25, 0, 0.16, "triangle"],
    [659.25, 0.09, 0.16, "triangle"],
    [783.99, 0.18, 0.18, "triangle"],
    [1046.5, 0.28, 0.32, "sine"],
  ],
  // Fanfarria corta con brillo.
  match: [
    [587.33, 0, 0.14, "square"],
    [739.99, 0.1, 0.14, "square"],
    [880, 0.2, 0.16, "square"],
    [1174.66, 0.32, 0.4, "triangle"],
    [1760, 0.34, 0.3, "sine"],
  ],
};

export function playSfx(name: Sfx): void {
  if (!isSoundOn()) return;
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const volume = name === "match" ? 0.06 : 0.12;
  for (const [frequency, delay, duration, type] of PATTERNS[name]) {
    tone(ctx, frequency, now + delay, duration, type, volume);
  }
}
