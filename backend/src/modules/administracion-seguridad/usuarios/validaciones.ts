import { EstadoRegistro, RolUsuario } from "@prisma/client";
import { ErrorApi } from "../../../utils/error.js";
import { validarContrasena, validarCorreo, validarCuerpo, texto } from "../../../utils/validaciones.js";

const ROLES = Object.values(RolUsuario);

export function idUsuario(valor: string | string[]): number {
  if (typeof valor !== "string") throw new ErrorApi(400, "El identificador de usuario no es válido.");
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id < 1) throw new ErrorApi(400, "El identificador de usuario no es válido.");
  return id;
}

export function nuevoUsuario(valor: unknown) {
  const body = validarCuerpo(valor);
  const permitido = ["nombre", "apellidos", "correo", "nombreUsuario", "contrasena", "rol"];
  const extra = Object.keys(body).filter((campo) => !permitido.includes(campo));
  if (extra.length) throw new ErrorApi(400, `Campos no permitidos: ${extra.join(", ")}.`);
  const contrasena = body.contrasena;
  if (typeof contrasena !== "string") throw new ErrorApi(400, "contrasena debe ser texto.");
  validarContrasena(contrasena);

  return {
    nombre: texto(body, "nombre", 1, 100),
    apellidos: texto(body, "apellidos", 1, 150),
    correo: validarCorreo(texto(body, "correo", 3, 254)),
    nombreUsuario: texto(body, "nombreUsuario", 3, 50),
    contrasena,
    rol: validarRol(body.rol),
  };
}

export function cambiosUsuario(valor: unknown) {
  const body = validarCuerpo(valor);
  const permitido = ["nombre", "apellidos", "correo", "nombreUsuario", "rol"];
  const extra = Object.keys(body).filter((campo) => !permitido.includes(campo));
  if (extra.length) throw new ErrorApi(400, `Campos no permitidos: ${extra.join(", ")}.`);
  if (!Object.keys(body).length) throw new ErrorApi(400, "Indique al menos un campo para actualizar.");

  return {
    ...(body.nombre !== undefined ? { nombre: texto(body, "nombre", 1, 100) } : {}),
    ...(body.apellidos !== undefined ? { apellidos: texto(body, "apellidos", 1, 150) } : {}),
    ...(body.correo !== undefined ? { correo: validarCorreo(texto(body, "correo", 3, 254)) } : {}),
    ...(body.nombreUsuario !== undefined ? { nombreUsuario: texto(body, "nombreUsuario", 3, 50) } : {}),
    ...(body.rol !== undefined ? { rol: validarRol(body.rol) } : {}),
  };
}

export function estadoUsuario(valor: unknown): EstadoRegistro {
  const body = validarCuerpo(valor);
  if (Object.keys(body).length !== 1 || (body.estado !== "ACTIVO" && body.estado !== "INACTIVO")) {
    throw new ErrorApi(400, "estado debe ser ACTIVO o INACTIVO.");
  }
  return body.estado;
}

function validarRol(valor: unknown): RolUsuario {
  if (typeof valor !== "string" || !ROLES.includes(valor as RolUsuario)) {
    throw new ErrorApi(400, "El rol indicado no es válido.");
  }
  return valor as RolUsuario;
}
