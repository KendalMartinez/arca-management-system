import nodemailer from "nodemailer";
import type { ConfiguracionSmtp } from "@prisma/client";
import { descifrar } from "./cifrado.js";
import { ErrorApi } from "./error.js";

export function crearTransporteSmtp(configuracion: ConfiguracionSmtp) {
  if (!configuracion.host || !configuracion.puerto) {
    throw new ErrorApi(503, "Configure el host y puerto SMTP antes de usar el correo.");
  }

  return nodemailer.createTransport({
    host: configuracion.host,
    port: configuracion.puerto,
    secure: configuracion.seguridad?.toUpperCase() === "SSL",
    requireTLS: configuracion.seguridad?.toUpperCase() === "TLS",
    ...(configuracion.usuario
      ? {
          auth: {
            user: configuracion.usuario,
            pass: configuracion.contrasenaEnc ? descifrar(configuracion.contrasenaEnc) : "",
          },
        }
      : {}),
  });
}
