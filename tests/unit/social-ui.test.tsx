import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Avatar, CompatRing, EmptyState, scoreTone } from "@/components/social/social-ui";
import { SiteFooter } from "@/components/site-footer";

/** Sesión 115: kit visual de las pantallas sociales. */
describe("kit social", () => {
  it("el avatar son iniciales con un color estable, decorativo y sin imágenes", () => {
    const a = renderToStaticMarkup(<Avatar seed="id-1" name="Ana Ruiz Gil" />);
    expect(a).toContain(">AG<");
    expect(a).toContain('aria-hidden="true"');
    expect(a).not.toMatch(/<img|src=/);
    expect(renderToStaticMarkup(<Avatar seed="id-1" name="Ana Ruiz Gil" />)).toBe(a);
  });

  it("el anillo muestra el porcentaje como texto y su tramo de color", () => {
    const html = renderToStaticMarkup(<CompatRing score={82} />);
    expect(html).toContain("82%");
    expect(html).toContain("de compatibilidad");
    expect(html).toContain('data-tone="high"');
    expect([scoreTone(90), scoreTone(60), scoreTone(20)]).toEqual(["high", "mid", "low"]);
  });

  it("el estado vacío lleva mascota decorativa, mensaje y llamada a la acción", () => {
    const html = renderToStaticMarkup(
      <EmptyState
        mascot="heart"
        title="Nada aún"
        action={{ href: "/explorar", label: "Explorar" }}
      >
        Texto
      </EmptyState>
    );
    expect(html).toContain("Nada aún");
    expect(html).toMatch(/<a[^>]*href="\/explorar"/);
    expect(html).toMatch(
      /data-mascot="heart"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-mascot="heart"/
    );
  });

  it("el pie enlaza a Créditos y licencias", () => {
    const html = renderToStaticMarkup(<SiteFooter />);
    expect(html).toMatch(/<a[^>]*href="\/creditos"[^>]*>Créditos y licencias<\/a>/);
  });
});
