import { ErrorApi } from "../../../utils/error.js";
import {
  validarCorreo,
  validarCuerpo,
  texto,
  type Cuerpo,
} from "../../../utils/validaciones.js";

function camposPermitidos(body: Cuerpo, permitidos: string[]) {
  const extra = Object.keys(body).filter((campo) => !permitidos.includes(campo));
  if (extra.length) throw new ErrorApi(400, `Campos no permitidos: ${extra.join(", ")}.`);
  if (!Object.keys(body).length) throw new ErrorApi(400, "Indique al menos un campo para actualizar.");
}

function textoOpcional(body: Cuerpo, campo: string, maximo = 5000): string | null | undefined {
  if (!(campo in body)) return undefined;
  const valor = body[campo];
  if (valor === null) return null;
  if (typeof valor !== "string" || valor.trim().length > maximo) {
    throw new ErrorApi(400, `${campo} debe ser texto de hasta ${maximo} caracteres o null.`);
  }
  return valor.trim() || null;
}

export function validarInstitucional(valor: unknown) {
  const body = validarCuerpo(valor);
  camposPermitidos(body, ["nombreAcademia", "logo", "telefono", "correo", "direccion", "datosAdicionales"]);
  return {
    ...(body.nombreAcademia !== undefined ? { nombreAcademia: texto(body, "nombreAcademia", 1, 200) } : {}),
    ...(body.logo !== undefined ? { logo: textoOpcional(body, "logo", 2000) } : {}),
    ...(body.telefono !== undefined ? { telefono: textoOpcional(body, "telefono", 50) } : {}),
    ...(body.correo !== undefined
      ? { correo: body.correo === null ? null : validarCorreo(texto(body, "correo", 3, 254)) }
      : {}),
    ...(body.direccion !== undefined ? { direccion: textoOpcional(body, "direccion", 500) } : {}),
    ...(body.datosAdicionales !== undefined
      ? { datosAdicionales: textoOpcional(body, "datosAdicionales", 5000) }
      : {}),
  };
}

export function validarSmtp(valor: unknown) {
  const body = validarCuerpo(valor);
  camposPermitidos(body, ["host", "puerto", "usuario", "contrasena", "remitente", "seguridad"]);
  let puerto: number | null | undefined;
  if ("puerto" in body) {
    if (body.puerto === null) puerto = null;
    else if (typeof body.puerto !== "number" || !Number.isInteger(body.puerto) || body.puerto < 1 || body.puerto > 65535) {
      throw new ErrorApi(400, "puerto debe ser un entero entre 1 y 65535 o null.");
    } else puerto = body.puerto;
  }
  let contrasena: string | null | undefined;
  if ("contrasena" in body) {
    if (body.contrasena === null) contrasena = null;
    else if (typeof body.contrasena !== "string" || body.contrasena.length > 500) {
      throw new ErrorApi(400, "contrasena debe ser texto de hasta 500 caracteres o null.");
    } else contrasena = body.contrasena;
  }
  const seguridad = textoOpcional(body, "seguridad", 10);
  if (seguridad && !["TLS", "SSL", "NONE"].includes(seguridad.toUpperCase())) {
    throw new ErrorApi(400, "seguridad debe ser TLS, SSL o NONE.");
  }
  return {
    ...(body.host !== undefined ? { host: textoOpcional(body, "host", 255) } : {}),
    ...(puerto !== undefined ? { puerto } : {}),
    ...(body.usuario !== undefined ? { usuario: textoOpcional(body, "usuario", 255) } : {}),
    ...(contrasena !== undefined ? { contrasena } : {}),
    ...(body.remitente !== undefined ? { remitente: textoOpcional(body, "remitente", 255) } : {}),
    ...(seguridad !== undefined ? { seguridad: seguridad?.toUpperCase() ?? null } : {}),
  };
}

export function validarRutas(valor: unknown) {
  const body = validarCuerpo(valor);
  camposPermitidos(body, ["rutaBaseDatos", "rutaRespaldoPredeterminada", "rutaTemporalPredeterminada", "rutaReportes", "rutaLogs"]);
  return {
    ...(body.rutaReportes !== undefined ? { rutaReportes: textoOpcional(body, "rutaReportes", 1000) } : {}),
    ...(body.rutaLogs !== undefined ? { rutaLogs: textoOpcional(body, "rutaLogs", 1000) } : {}),
    ...(body.rutaBaseDatos !== undefined ? { rutaBaseDatos: textoOpcional(body, "rutaBaseDatos", 1000) } : {}),
    ...(body.rutaRespaldoPredeterminada !== undefined
      ? { rutaRespaldoPredeterminada: textoOpcional(body, "rutaRespaldoPredeterminada", 1000) }
      : {}),
    ...(body.rutaTemporalPredeterminada !== undefined
      ? { rutaTemporalPredeterminada: textoOpcional(body, "rutaTemporalPredeterminada", 1000) }
      : {}),
  };
}

export function validarGoogleDrive(valor: unknown) {
  const body = validarCuerpo(valor);
  camposPermitidos(body, ["conectado", "cuentaCorreo", "refreshToken", "carpetaId", "carpetaNombre"]);
  if (body.conectado !== undefined && typeof body.conectado !== "boolean") {
    throw new ErrorApi(400, "conectado debe ser booleano.");
  }
  return {
    ...(body.conectado !== undefined ? { conectado: body.conectado } : {}),
    ...(body.cuentaCorreo !== undefined
      ? { cuentaCorreo: body.cuentaCorreo === null ? null : validarCorreo(texto(body, "cuentaCorreo", 3, 254)) }
      : {}),
    ...(body.refreshToken !== undefined
      ? { refreshToken: body.refreshToken === null ? null : texto(body, "refreshToken", 20, 4096) }
      : {}),
    ...(body.carpetaId !== undefined ? { carpetaId: textoOpcional(body, "carpetaId", 500) } : {}),
    ...(body.carpetaNombre !== undefined ? { carpetaNombre: textoOpcional(body, "carpetaNombre", 500) } : {}),
  };
}
