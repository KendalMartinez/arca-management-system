import { ErrorApi } from "../../../utils/error.js";

export function contrasena(cuerpo: Record<string, unknown>, campo: string): string {
  const valor = cuerpo[campo];
  if (typeof valor !== "string" || valor.length === 0 || valor.length > 200) {
    throw new ErrorApi(400, `${campo} debe ser una cadena válida.`);
  }
  return valor;
}
