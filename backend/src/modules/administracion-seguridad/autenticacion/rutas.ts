import { RolUsuario } from "@prisma/client";
import { requiereRol } from "../../../middleware/autorizar-rol.js";
import { Router } from "express";
import { requiereAutenticacion } from "../../../middleware/autenticacion.js";
import { AutenticacionControlador } from "./controlador.js";

const rutas = Router();
const controlador = new AutenticacionControlador();

rutas.get("/estado-inicial", controlador.estadoInicial);
rutas.post("/configuracion-inicial", controlador.configurarAdministrador);
rutas.post("/login", controlador.iniciarSesion);
rutas.post("/refresh", controlador.renovarSesion);
rutas.post("/logout", controlador.cerrarSesion);
rutas.post("/recuperacion", controlador.solicitarRecuperacion);
rutas.post("/recuperacion/restablecer", controlador.restablecerContrasena);
rutas.get("/sesion", requiereAutenticacion, controlador.perfil);
rutas.patch("/contrasena", requiereAutenticacion, controlador.cambiarContrasena);

rutas.patch("/perfil", requiereAutenticacion, requiereRol(RolUsuario.ADMINISTRADOR_GENERAL), controlador.editarPerfil);
rutas.post("/logout-todas", requiereAutenticacion, controlador.cerrarTodas);

export default rutas;
