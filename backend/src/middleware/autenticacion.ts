import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { RolUsuario } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ErrorApi } from "../utils/error.js";

export interface UsuarioAutenticado {
  id: number;
  rol: RolUsuario;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

function secretoAcceso(): string {
  const secreto = process.env.JWT_SECRETO;
  if (!secreto || secreto.length < 32 || secreto.startsWith("REEMPLAZAR_")) {
    throw new ErrorApi(503, "Configure un JWT_SECRETO seguro de al menos 32 caracteres.");
  }
  return secreto;
}

export function firmarTokenAcceso(usuario: UsuarioAutenticado & { versionSesion: number }, segundos: number): string {
  return jwt.sign({ rol: usuario.rol, version: usuario.versionSesion }, secretoAcceso(), {
    subject: String(usuario.id),
    expiresIn: segundos,
    issuer: "arca-management-api",
    audience: "arca-management-client",
  });
}

export function verificarTokenAcceso(token: string): JwtPayload {
  return jwt.verify(token, secretoAcceso(), {
    issuer: "arca-management-api",
    audience: "arca-management-client",
  }) as JwtPayload;
}

export async function requiereAutenticacion(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const autorizacion = request.get("authorization");
    const [esquema, token, extra] = autorizacion?.split(" ") ?? [];
    if (esquema !== "Bearer" || !token || extra) {
      throw new ErrorApi(401, "Se requiere un token de acceso Bearer válido.");
    }

    const payload = verificarTokenAcceso(token);
    const id = Number(payload.sub);
    const usuario = await prisma.usuario.findUnique({
      where: { id },
      select: { id: true, rol: true, estado: true, versionSesion: true },
    });
    if (!usuario || usuario.estado !== "ACTIVO" || payload.version !== usuario.versionSesion) {
      throw new ErrorApi(401, "La sesión no es válida o la cuenta está inactiva.");
    }

    request.usuario = { id: usuario.id, rol: usuario.rol };
    next();
  } catch (error) {
    next(error instanceof ErrorApi ? error : new ErrorApi(401, "El token de acceso no es válido."));
  }
}
