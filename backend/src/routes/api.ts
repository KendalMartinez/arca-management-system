import { Router } from "express";
import administracionSeguridad from "../modules/administracion-seguridad/rutas.js";

const api = Router();

api.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

api.use(administracionSeguridad);

export default api;
