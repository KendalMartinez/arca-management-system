import { Router } from "express";
import { RolUsuario } from "@prisma/client";
import { requiereAutenticacion } from "../../../middleware/autenticacion.js";
import { requiereRol } from "../../../middleware/autorizar-rol.js";
import { ConfiguracionControlador } from "./controlador.js";

const rutas = Router();
const controlador = new ConfiguracionControlador();

rutas.use(requiereAutenticacion, requiereRol(RolUsuario.ADMINISTRADOR_GENERAL));
rutas.route("/institucional")
  .get(controlador.obtenerInstitucional)
  .put(controlador.guardarInstitucional)
  .patch(controlador.guardarInstitucional);
rutas.route("/smtp")
  .get(controlador.obtenerSmtp)
  .put(controlador.guardarSmtp)
  .patch(controlador.guardarSmtp);
rutas.post("/smtp/probar", controlador.probarSmtp);
rutas.get("/rutas", controlador.obtenerRutas);
rutas.put("/rutas", controlador.guardarRutas);
rutas.post("/google-drive/probar", controlador.probarDrive);
rutas.route("/google-drive")
  .get(controlador.obtenerGoogleDrive)
  .put(controlador.guardarGoogleDrive)
  .patch(controlador.guardarGoogleDrive);

rutas.get("/seguridad", controlador.obtenerSeguridad);
rutas.put("/seguridad", controlador.guardarSeguridad);
rutas.get("/seguridad/eventos", controlador.obtenerEventos);

export default rutas;
