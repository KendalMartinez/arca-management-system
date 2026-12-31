import { validarCuerpo, validarCorreo, texto } from "../../../utils/validaciones.js";
import type { Request, Response } from "express";
import { ConfiguracionServicio } from "./servicio.js";
import {
  validarGoogleDrive,
  validarInstitucional,
  validarRutas,
  validarSmtp,
} from "./validaciones.js";

export class ConfiguracionControlador {
  private servicio(request: Request) {
    return new ConfiguracionServicio(request.usuario);
  }

  obtenerSeguridad = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).obtenerSeguridad() });
  };

  guardarSeguridad = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).guardarSeguridad(request.body) });
  };

  obtenerEventos = async (request: Request, response: Response) => {
    response.json({ eventos: await this.servicio(request).obtenerEventos() });
  };

  obtenerInstitucional = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).obtenerInstitucional() });
  };

  guardarInstitucional = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).guardarInstitucional(validarInstitucional(request.body)) });
  };

  obtenerSmtp = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).obtenerSmtp() });
  };

  guardarSmtp = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).guardarSmtp(validarSmtp(request.body)) });
  };

  probarSmtp = async (request: Request, response: Response) => {
    response.json(await this.servicio(request).probarSmtp());
  };

  obtenerRutas = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).obtenerRutas() });
  };

  guardarRutas = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).guardarRutas(validarRutas(request.body)) });
  };

  obtenerGoogleDrive = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).obtenerGoogleDrive() });
  };

  probarDrive = async (request: Request, response: Response) => {
    const body = validarCuerpo(request.body);
    const archivo = await this.servicio(request).probarDrive(
      validarCorreo(texto(body, "cuentaCorreo", 3, 254)), texto(body, "accessToken", 20, 4096),
    );
    response.status(201).json({ archivo });
  };

  guardarGoogleDrive = async (request: Request, response: Response) => {
    response.json({ configuracion: await this.servicio(request).guardarGoogleDrive(validarGoogleDrive(request.body)) });
  };
}
