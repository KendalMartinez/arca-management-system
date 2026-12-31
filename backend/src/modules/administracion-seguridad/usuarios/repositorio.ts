import { prisma } from "../../../config/prisma.js";
import type { EstadoRegistro, RolUsuario } from "@prisma/client";

const camposPublicos = {
  id: true,
  nombre: true,
  apellidos: true,
  correo: true,
  nombreUsuario: true,
  rol: true,
  estado: true,
  ultimoInicioSesion: true,
  creadoEn: true,
  actualizadoEn: true,
} as const;

export class UsuariosRepositorio {
  buscarPorCorreo(correo: string) {
    return prisma.usuario.findUnique({ where: { correo }, select: { id: true } });
  }

  buscarPorNombreUsuario(nombreUsuario: string) {
    return prisma.usuario.findUnique({ where: { nombreUsuario }, select: { id: true } });
  }

  listar(roles: RolUsuario[]) {
    return prisma.usuario.findMany({
      where: { rol: { in: roles } },
      select: camposPublicos,
      orderBy: [{ apellidos: "asc" }, { nombre: "asc" }],
    });
  }

  buscar(id: number) {
    return prisma.usuario.findUnique({
      where: { id },
      select: camposPublicos,
    });
  }

  crear(datos: {
    nombre: string;
    apellidos: string;
    correo: string;
    nombreUsuario: string;
    contrasenaHash: string;
    rol: RolUsuario;
  }) {
    return prisma.usuario.create({
      data: datos,
      select: camposPublicos,
    });
  }

  actualizar(
    id: number,
    datos: {
      nombre?: string;
      apellidos?: string;
      correo?: string;
      nombreUsuario?: string;
      rol?: RolUsuario;
    },
  ) {
    return prisma.usuario.update({
      where: { id },
      data: datos,
      select: camposPublicos,
    });
  }

  cambiarEstado(id: number, estado: EstadoRegistro) {
    return prisma.$transaction(async tx => {
      const desactivar = estado === "INACTIVO";
      const usuario = await tx.usuario.update({
        where: { id },
        data: { estado, ...(desactivar && { versionSesion: { increment: 1 } }) },
        select: camposPublicos,
      });
      if (desactivar) {
        await tx.tokenSesion.updateMany({
          where: { usuarioId: id, revocadoEn: null },
          data: { revocadoEn: new Date() },
        });
        await tx.tokenRecuperacion.updateMany({
          where: { usuarioId: id, usado: false },
          data: { usado: true },
        });
      }
      return usuario;
    });
  }
}
