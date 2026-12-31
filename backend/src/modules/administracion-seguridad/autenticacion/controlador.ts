import type { Request, Response } from "express";
import { ErrorApi } from "../../../utils/error.js";
import { AutenticacionServicio } from "./servicio.js";
import { texto, validarCorreo, validarCuerpo } from "../../../utils/validaciones.js";
import { contrasena } from "./validaciones.js";

export class AutenticacionControlador {
  constructor(private readonly servicio = new AutenticacionServicio()) {}

  estadoInicial = async (_request: Request, response: Response) => {
    response.json({ requiereConfiguracion: await this.servicio.requiereConfiguracionInicial() });
  };

  configurarAdministrador = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    const usuario = await this.servicio.configurarAdministrador({
      nombre: texto(body, "nombre", 1, 100),
      apellidos: texto(body, "apellidos", 1, 150),
      correo: validarCorreo(texto(body, "correo", 3, 254)),
      nombreUsuario: texto(body, "nombreUsuario", 3, 50),
      contrasena: contrasena(body, "contrasena"),
    });
    response.status(201).json(usuario);
  };

  iniciarSesion = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    const resultado = await this.servicio.iniciarSesion(
      texto(body, "identificador", 1, 254),
      contrasena(body, "contrasena"),
    );
    response.json(resultado);
  };

  renovarSesion = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    response.json(await this.servicio.renovarSesion(texto(body, "refreshToken", 20, 4096)));
  };

  cerrarSesion = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    await this.servicio.cerrarSesion(texto(body, "refreshToken", 20, 4096));
    response.json({ mensaje: "Sesión cerrada." });
  };

  editarPerfil = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    const campos = Object.keys(body).filter(k => k !== "contrasenaActual");
    if (!campos.length || campos.some(k => !["nombre", "apellidos", "correo", "nombreUsuario"].includes(k))) {
      throw new ErrorApi(400, "Solo puede editar nombre, apellidos, correo y nombreUsuario.");
    }
    const usuario = await this.servicio.editarPerfil(request.usuario!.id, contrasena(body, "contrasenaActual"), {
      ...(body.nombre !== undefined && { nombre: texto(body, "nombre", 1, 100) }),
      ...(body.apellidos !== undefined && { apellidos: texto(body, "apellidos", 1, 150) }),
      ...(body.correo !== undefined && { correo: validarCorreo(texto(body, "correo", 3, 254)) }),
      ...(body.nombreUsuario !== undefined && { nombreUsuario: texto(body, "nombreUsuario", 3, 50) }),
    });
    response.json({ usuario });
  };

  cerrarTodas = async (request: Request, response: Response) => {
    response.json(await this.servicio.cerrarTodas(request.usuario!.id));
  };

  perfil = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    response.json({ usuario: await this.servicio.obtenerPerfil(request.usuario.id) });
  };

  cambiarContrasena = async (request: Request, response: Response) => {
    if (!request.usuario) throw new ErrorApi(401, "Se requiere una sesión activa.");
    const body = validarCuerpo(request.body);
    response.json(await this.servicio.cambiarContrasena(
      request.usuario.id,
      contrasena(body, "contrasenaActual"),
      contrasena(body, "contrasenaNueva"),
    ));
  };

  solicitarRecuperacion = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    response.json(await this.servicio.solicitarRecuperacion(
      validarCorreo(texto(body, "correo", 3, 254)),
    ));
  };

  restablecerContrasena = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    response.json(await this.servicio.restablecerContrasena(
      texto(body, "token", 20, 200),
      contrasena(body, "contrasenaNueva"),
    ));
  };
}
