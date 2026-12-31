import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ErrorApi } from "../utils/error.js";

export const manejadorErrores: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error?.type === "entity.parse.failed") {
    response.status(400).json({ error: "El cuerpo contiene JSON inválido." });
    return;
  }
  if (error?.type === "entity.too.large") {
    response.status(413).json({ error: "El cuerpo supera el límite de 1 MB." });
    return;
  }

  if (error instanceof ErrorApi) {
    response.status(error.estado).json({ error: error.message });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      response.status(409).json({ error: "El correo o nombre de usuario ya está registrado." });
      return;
    }
    if (error.code === "P2025") {
      response.status(404).json({ error: "No se encontró el registro solicitado." });
      return;
    }
  }

  console.error("Error no controlado en la API:", error);
  response.status(500).json({ error: "Ocurrió un error interno." });
};
