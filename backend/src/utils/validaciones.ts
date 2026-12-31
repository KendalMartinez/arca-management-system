import { ErrorApi } from "./error.js";

export type Cuerpo = Record<string, unknown>;

export function validarCuerpo(valor: unknown): Cuerpo {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) {
    throw new ErrorApi(400, "El cuerpo de la solicitud debe ser un objeto JSON.");
  }
  return valor as Cuerpo;
}

export function texto(cuerpo: Cuerpo, campo: string, minimo = 1, maximo = 200): string {
  const valor = cuerpo[campo];
  if (typeof valor !== "string" || valor.trim().length < minimo || valor.trim().length > maximo) {
    throw new ErrorApi(400, `${campo} debe ser texto de ${minimo} a ${maximo} caracteres.`);
  }
  return valor.trim();
}

export function validarCorreo(correo: string): string {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new ErrorApi(400, "El correo no tiene un formato válido.");
  }
  return correo.toLowerCase();
}

export function validarContrasena(contrasena: string, minimo = 12): void {
  if (
    contrasena.length < minimo || Buffer.byteLength(contrasena) > 72 ||
    contrasena.length > 72 ||
    !/[a-z]/.test(contrasena) ||
    !/[A-Z]/.test(contrasena) ||
    !/[0-9]/.test(contrasena)
  ) {
    throw new ErrorApi(
      400,
      `Use al menos ${minimo} caracteres, máximo 72 bytes, con mayúscula, minúscula y número.`,
    );
  }
}
