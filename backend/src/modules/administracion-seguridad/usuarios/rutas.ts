import { Router } from "express";
import { RolUsuario } from "@prisma/client";
import { requiereAutenticacion } from "../../../middleware/autenticacion.js";
import { requiereRol } from "../../../middleware/autorizar-rol.js";
import { UsuariosControlador } from "./controlador.js";

const rutas = Router();
const controlador = new UsuariosControlador();
const administradores = [
  RolUsuario.ADMINISTRADOR_GENERAL,
  RolUsuario.ADMINISTRADOR_NEGOCIO,
];

rutas.use(requiereAutenticacion, requiereRol(...administradores));
rutas.get("/", controlador.listar);
rutas.post("/", controlador.crear);
rutas.get("/:id", controlador.obtener);
rutas.patch("/:id", controlador.actualizar);
rutas.patch("/:id/estado", controlador.cambiarEstado);

export default rutas;
