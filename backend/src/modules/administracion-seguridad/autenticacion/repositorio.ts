import { createHash } from "node:crypto";
import { prisma } from "../../../config/prisma.js";

export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export class AutenticacionRepositorio {
  async requiereConfiguracionInicial() {
    return (await this.contarUsuarios()) === 0;
  }

  contarUsuarios() {
    return prisma.usuario.count();
  }

  buscarPorCorreo(correo: string) {
    return prisma.usuario.findUnique({ where: { correo } });
  }

  buscarPorNombreUsuario(nombreUsuario: string) {
    return prisma.usuario.findUnique({ where: { nombreUsuario } });
  }

  buscarUsuarioActivo(id: number) {
    return prisma.usuario.findFirst({
      where: { id, estado: "ACTIVO" },
    });
  }

  crearPrimerAdministrador(datos: {
    nombre: string;
    apellidos: string;
    correo: string;
    nombreUsuario: string;
    contrasenaHash: string;
    rol: "ADMINISTRADOR_GENERAL";
  }) {
    return prisma.$transaction(async (tx) => {
      if (await tx.usuario.count() > 0) return null;
      return tx.usuario.create({ data: datos });
    });
  }

  registrarFallo(id: number, maximo: number, minutos: number) {
    return prisma.$transaction(async tx => {
      const actual = await tx.usuario.findUniqueOrThrow({ where: { id } });
      if (actual.bloqueoHasta && actual.bloqueoHasta > new Date()) return;
      const intentos = actual.intentosFallidos + 1;
      await tx.usuario.update({
        where: { id },
        data: intentos >= maximo
          ? { intentosFallidos: 0, bloqueoHasta: new Date(Date.now() + minutos * 60000) }
          : { intentosFallidos: intentos },
      });
    });
  }

  cerrarTodas(usuarioId: number) {
    return prisma.$transaction([
      prisma.usuario.update({ where: { id: usuarioId }, data: { versionSesion: { increment: 1 } } }),
      prisma.tokenSesion.updateMany({ where: { usuarioId, revocadoEn: null }, data: { revocadoEn: new Date() } }),
    ]);
  }

  actualizarPerfil(id: number, datos: { nombre?: string; apellidos?: string; correo?: string; nombreUsuario?: string }) {
    return prisma.$transaction(async tx => {
      const usuario = await tx.usuario.update({ where: { id }, data: datos });
      if (datos.correo) {
        await tx.tokenRecuperacion.updateMany({ where: { usuarioId: id, usado: false }, data: { usado: true } });
      }
      return usuario;
    });
  }

  registrarInicioSesion(usuarioId: number) {
    return prisma.usuario.update({
      where: { id: usuarioId },
      data: { ultimoInicioSesion: new Date(), intentosFallidos: 0, bloqueoHasta: null },
    });
  }

  async crearSesion(usuarioId: number, token: string, expiraEn: Date) {
    await prisma.tokenSesion.create({
      data: { usuarioId, tokenHash: hashToken(token), expiraEn },
    });
  }

  buscarSesion(token: string) {
    return prisma.tokenSesion.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { usuario: true },
    });
  }

  async rotarSesion(id: number, usuarioId: number, anterior: string, nuevo: string, expiraEn: Date) {
    return prisma.$transaction(async (tx) => {
      const revocada = await tx.tokenSesion.updateMany({
        where: {
          id,
          usuarioId,
          tokenHash: hashToken(anterior),
          revocadoEn: null,
          expiraEn: { gt: new Date() },
        },
        data: { revocadoEn: new Date() },
      });
      if (revocada.count !== 1) return false;

      await tx.tokenSesion.create({
        data: { usuarioId, tokenHash: hashToken(nuevo), expiraEn },
      });
      return true;
    });
  }

  revocarSesion(token: string) {
    return prisma.tokenSesion.updateMany({
      where: { tokenHash: hashToken(token), revocadoEn: null },
      data: { revocadoEn: new Date() },
    });
  }

  async crearTokenRecuperacion(usuarioId: number, token: string, expiraEn: Date) {
    await prisma.$transaction([
      prisma.tokenRecuperacion.updateMany({
        where: { usuarioId, usado: false },
        data: { usado: true },
      }),
      prisma.tokenRecuperacion.create({
        data: { usuarioId, tokenHash: hashToken(token), expiraEn },
      }),
    ]);
  }

  buscarTokenRecuperacion(token: string) {
    return prisma.tokenRecuperacion.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { usuario: true },
    });
  }

  async restablecerContrasena(usuarioId: number, tokenId: number, contrasenaHash: string) {
    return prisma.$transaction(async (tx) => {
      const tokenActualizado = await tx.tokenRecuperacion.updateMany({
        where: {
          id: tokenId,
          usuarioId,
          usado: false,
          expiraEn: { gt: new Date() },
        },
        data: { usado: true },
      });
      if (tokenActualizado.count !== 1) return false;

      await tx.usuario.update({
        where: { id: usuarioId },
        data: { contrasenaHash, versionSesion: { increment: 1 }, intentosFallidos: 0, bloqueoHasta: null },
      });
      await tx.tokenSesion.updateMany({
        where: { usuarioId, revocadoEn: null },
        data: { revocadoEn: new Date() },
      });
      return true;
    });
  }

  cambiarContrasena(usuarioId: number, contrasenaHash: string) {
    return prisma.$transaction([
      prisma.tokenRecuperacion.updateMany({ where: { usuarioId, usado: false }, data: { usado: true } }),
      prisma.usuario.update({
        where: { id: usuarioId },
        data: { contrasenaHash, versionSesion: { increment: 1 }, intentosFallidos: 0, bloqueoHasta: null },
      }),
      prisma.tokenSesion.updateMany({
        where: { usuarioId, revocadoEn: null },
        data: { revocadoEn: new Date() },
      }),
    ]);
  }

  obtenerSmtp() {
    return prisma.configuracionSmtp.findUnique({ where: { id: 1 } });
  }
}
