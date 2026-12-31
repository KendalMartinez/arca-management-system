import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { ErrorApi } from "./error.js";

function obtenerClave(): Buffer {
  const secreto = process.env.CONFIGURACION_SECRETO;
  if (!secreto || secreto.length < 32 || secreto.startsWith("REEMPLAZAR_")) {
    throw new ErrorApi(
      503,
      "CONFIGURACION_SECRETO debe contener al menos 32 caracteres para proteger credenciales.",
    );
  }

  return createHash("sha256").update(secreto).digest();
}

export function cifrar(valor: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", obtenerClave(), iv);
  const contenido = Buffer.concat([cipher.update(valor, "utf8"), cipher.final()]);

  return [iv, cipher.getAuthTag(), contenido].map((parte) => parte.toString("base64")).join(".");
}

export function descifrar(valor: string): string {
  const [ivCodificado, etiquetaCodificada, contenidoCodificado] = valor.split(".");
  if (!ivCodificado || !etiquetaCodificada || !contenidoCodificado) {
    throw new ErrorApi(500, "El valor cifrado almacenado no tiene un formato válido.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    obtenerClave(),
    Buffer.from(ivCodificado, "base64"),
  );
  decipher.setAuthTag(Buffer.from(etiquetaCodificada, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(contenidoCodificado, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
