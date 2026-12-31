import { Router } from "express";
import autenticacionRutas from "./autenticacion/rutas.js";
import configuracionRutas from "./configuracion/rutas.js";
import usuariosRutas from "./usuarios/rutas.js";

const rutas = Router();

rutas.use("/autenticacion", autenticacionRutas);
rutas.use("/usuarios", usuariosRutas);
rutas.use("/configuracion", configuracionRutas);

export default rutas;
