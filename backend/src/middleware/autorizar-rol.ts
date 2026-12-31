import type { NextFunction, Request, Response } from "express";
import type { RolUsuario } from "@prisma/client";
import { ErrorApi } from "../utils/error.js";

export function requiereRol(...roles: RolUsuario[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (!request.usuario || !roles.includes(request.usuario.rol)) {
      next(new ErrorApi(403, "No tiene permisos para realizar esta operación."));
      return;
    }
    next();
  };
}
