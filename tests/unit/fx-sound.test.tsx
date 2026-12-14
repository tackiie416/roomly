import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// Sesión 107: sonidos sintetizados, silenciables por navegador, y piezas
// decorativas (confeti, botón de sonido) que no rompen sin JavaScript.

class FakeOscillator {
  type = "sine";
  frequency = { setValueAtTime: vi.fn() };
  connect = vi.fn(() => ({ connect: vi.fn() }));
  start = vi.fn();
  stop = vi.fn();
}
class FakeGain {
  gain = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  connect = vi.fn();
}
const created: FakeOscillator[] = [];
class FakeAudioContext {
  state = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn();
  createOscillator() {
    const osc = new FakeOscillator();
    created.push(osc);
    return osc;
  }
  createGain() {
    return new FakeGain();
  }
}

// Entorno node: un `window` mínimo con almacenamiento y eventos.
function fakeWindow() {
  const store = new Map<string, string>();
  const target = new EventTarget();
  return {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      clear: () => store.clear(),
    },
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    AudioContext: FakeAudioContext as unknown,
  };
}

beforeEach(() => {
  created.length = 0;
  vi.stubGlobal("window", fakeWindow());
  vi.resetModules();
});
afterEach(() => vi.unstubAllGlobals());

describe("lib/fx/sound", () => {
  it("suena por defecto y cada sonido usa varias notas cortas", async () => {
    const { isSoundOn, playSfx } = await import("@/lib/fx/sound");
    expect(isSoundOn()).toBe(true);
    playSfx("pop");
    expect(created.length).toBe(2);
    playSfx("match");
    expect(created.length).toBe(7);
  });

  it("silenciado no crea ninguna nota, y la preferencia se recuerda", async () => {
    const { isSoundOn, playSfx, setSoundOn } = await import("@/lib/fx/sound");
    setSoundOn(false);
    expect(window.localStorage.getItem("roomly:sound")).toBe("off");
    expect(isSoundOn()).toBe(false);
    playSfx("success");
    expect(created).toHaveLength(0);
    setSoundOn(true);
    expect(isSoundOn()).toBe(true);
  });

  it("sin Web Audio no falla", async () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    const { playSfx } = await import("@/lib/fx/sound");
    expect(() => playSfx("click")).not.toThrow();
  });
});

describe("piezas decorativas", () => {
  it("la capa de celebración es decorativa y no tapa la página", async () => {
    const { Celebrate } = await import("@/components/fx/celebrate");
    const html = renderToStaticMarkup(<Celebrate kind="match" />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("pointer-events-none");
    expect(html).toContain('data-kind="match"');
  });

  it("el botón de sonido no aparece sin JavaScript (HTML del servidor)", async () => {
    const { SoundToggle } = await import("@/components/fx/sound-toggle");
    expect(renderToStaticMarkup(<SoundToggle />)).toBe("");
  });
});
