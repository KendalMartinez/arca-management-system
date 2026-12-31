import { prisma } from "../../../config/prisma.js";

export class ConfiguracionRepositorio {
  obtenerInstitucional() {
    return prisma.configuracionInstitucional.findUnique({ where: { id: 1 } });
  }

  guardarInstitucional(datos: {
    nombreAcademia: string;
    logo: string | null;
    telefono: string | null;
    correo: string | null;
    direccion: string | null;
    datosAdicionales: string | null;
  }) {
    return prisma.configuracionInstitucional.upsert({
      where: { id: 1 },
      create: { id: 1, ...datos },
      update: datos,
    });
  }

  obtenerSmtp() {
    return prisma.configuracionSmtp.findUnique({ where: { id: 1 } });
  }

  guardarSmtp(datos: {
    host: string | null;
    puerto: number | null;
    usuario: string | null;
    contrasenaEnc: string | null;
    remitente: string | null;
    seguridad: string | null;
  }) {
    return prisma.configuracionSmtp.upsert({
      where: { id: 1 },
      create: { id: 1, ...datos },
      update: datos,
    });
  }

  obtenerRutas() {
    return prisma.configuracionRutas.findUnique({ where: { id: 1 } });
  }

  guardarRutas(datos: {
    rutaReportes: string | null;
    rutaLogs: string | null;
    rutaBaseDatos: string | null;
    rutaRespaldoPredeterminada: string | null;
    rutaTemporalPredeterminada: string | null;
  }) {
    return prisma.configuracionRutas.upsert({
      where: { id: 1 },
      create: { id: 1, ...datos },
      update: datos,
    });
  }

  obtenerGoogleDrive() {
    return prisma.configuracionGoogleDrive.findUnique({ where: { id: 1 } });
  }

  guardarGoogleDrive(datos: {
    conectado: boolean;
    cuentaCorreo: string | null;
    refreshTokenEnc: string | null;
    carpetaId: string | null;
    carpetaNombre: string | null;
  }) {
    return prisma.configuracionGoogleDrive.upsert({
      where: { id: 1 },
      create: { id: 1, ...datos },
      update: datos,
    });
  }
}
