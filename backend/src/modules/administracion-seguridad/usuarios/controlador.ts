import type { Request, Response } from "express";
import { ErrorApi } from "../../../utils/error.js";
import { UsuariosServicio } from "./servicio.js";
import { cambiosUsuario, estadoUsuario, idUsuario, nuevoUsuario } from "./validaciones.js";

export class UsuariosControlador {
  constructor(private readonly servicio = new UsuariosServicio()) {}

  listar = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.json({ usuarios: await this.servicio.listar(request.usuario.rol) });
  };

  obtener = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.json({
      usuario: await this.servicio.obtener(request.usuario.rol, idUsuario(request.params.id)),
    });
  };

  crear = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.status(201).json({
      usuario: await this.servicio.crear(
        request.usuario.rol,
        nuevoUsuario(request.body),
      ),
    });
  };

  actualizar = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.json({
      usuario: await this.servicio.actualizar(
        request.usuario.id,
        request.usuario.rol,
        idUsuario(request.params.id),
        cambiosUsuario(request.body),
      ),
    });
  };

  cambiarEstado = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.json({
      usuario: await this.servicio.cambiarEstado(
        request.usuario.id,
        request.usuario.rol,
        idUsuario(request.params.id),
        estadoUsuario(request.body),
      ),
    });
  };
}
