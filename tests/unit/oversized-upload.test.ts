import { describe, expect, it } from "vitest";
import {
  SERVER_ACTION_BODY_LIMIT_BYTES,
  oversizedPhotoUploadRedirect,
} from "@/lib/uploads/oversized-upload";
import nextConfig from "@/next.config";

const ROOM = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";
const PATH = `/habitaciones/${ROOM}/fotos`;
const base = {
  method: "POST",
  pathname: PATH,
  nextAction: null,
  contentLength: String(SERVER_ACTION_BODY_LIMIT_BYTES + 1),
};

describe("oversizedPhotoUploadRedirect (sesión 91)", () => {
  it("usa el mismo límite que serverActions.bodySizeLimit", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe("5mb");
    expect(SERVER_ACTION_BODY_LIMIT_BYTES).toBe(5 * 1024 * 1024);
  });

  it("redirige a la misma página con el aviso si un envío sin JavaScript pasa de 5 MB", () => {
    expect(oversizedPhotoUploadRedirect(base)).toBe(
      `${PATH}?error=foto-demasiado-grande`
    );
  });

  it("no actúa en el límite exacto ni por debajo", () => {
    for (const size of [SERVER_ACTION_BODY_LIMIT_BYTES, 4 * 1024 * 1024, 0]) {
      expect(
        oversizedPhotoUploadRedirect({ ...base, contentLength: String(size) })
      ).toBeNull();
    }
  });

  it("no actúa con JavaScript (cabecera Next-Action)", () => {
    expect(oversizedPhotoUploadRedirect({ ...base, nextAction: "abc123" })).toBeNull();
  });

  it("no actúa sin Content-Length o con un valor que no es un número", () => {
    for (const contentLength of [null, "", "-1", "6e6", "abc", " 6000000"]) {
      expect(oversizedPhotoUploadRedirect({ ...base, contentLength })).toBeNull();
    }
  });

  it("solo en POST", () => {
    for (const method of ["GET", "HEAD", "PUT"]) {
      expect(oversizedPhotoUploadRedirect({ ...base, method })).toBeNull();
    }
    expect(oversizedPhotoUploadRedirect({ ...base, method: "post" })).not.toBeNull();
  });

  it("solo en /habitaciones/<uuid>/fotos: nunca construye otra ruta", () => {
    for (const pathname of [
      "/habitaciones/nueva",
      `/habitaciones/${ROOM}/editar`,
      `/habitaciones/${ROOM}/fotos/extra`,
      "/habitaciones/no-es-uuid/fotos",
      `//evil.example/habitaciones/${ROOM}/fotos`,
      `/x/habitaciones/${ROOM}/fotos`,
      "/perfil",
    ]) {
      expect(oversizedPhotoUploadRedirect({ ...base, pathname })).toBeNull();
    }
  });
});
