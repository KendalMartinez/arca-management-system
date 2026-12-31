import { politica } from "../seguridad.js";
import { validarContrasena } from "../../../utils/validaciones.js";
import bcrypt from "bcryptjs";
import { type EstadoRegistro, RolUsuario, type Usuario } from "@prisma/client";
import { ErrorApi } from "../../../utils/error.js";
import { UsuariosRepositorio } from "./repositorio.js";

type DatosNuevoUsuario = Pick<Usuario, "nombre" | "apellidos" | "correo" | "nombreUsuario" | "rol"> & {
  contrasena: string;
};
type CambiosUsuario = Partial<Pick<Usuario, "nombre" | "apellidos" | "correo" | "nombreUsuario" | "rol">>;

const rolesAdministrables: Record<RolUsuario, RolUsuario[]> = {
  ADMINISTRADOR_GENERAL: [RolUsuario.ADMINISTRADOR_NEGOCIO, RolUsuario.EMPLEADO],
  ADMINISTRADOR_NEGOCIO: [RolUsuario.EMPLEADO],
  EMPLEADO: [],
};

export class UsuariosServicio {
  constructor(private readonly repositorio = new UsuariosRepositorio()) {}

  listar(rolActor: RolUsuario) {
    const roles = rolesAdministrables[rolActor];
    if (!roles.length) throw new ErrorApi(403, "Su rol no puede consultar la administración de usuarios.");
    return this.repositorio.listar(roles);
  }

  async obtener(rolActor: RolUsuario, id: number) {
    const usuario = await this.repositorio.buscar(id);
    if (!usuario || !rolesAdministrables[rolActor].includes(usuario.rol)) {
      throw new ErrorApi(404, "No se encontró el usuario solicitado.");
    }
    return usuario;
  }

  async crear(actorRol: RolUsuario, datos: DatosNuevoUsuario) {
    this.validarJerarquia(actorRol, datos.rol);
    validarContrasena(datos.contrasena, (await politica()).longitudMinima);
    if (await this.repositorio.buscarPorCorreo(datos.correo) || await this.repositorio.buscarPorNombreUsuario(datos.nombreUsuario)) {
      throw new ErrorApi(409, "El correo o nombre de usuario ya está registrado.");
    }
    return this.repositorio.crear({
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      correo: datos.correo,
      nombreUsuario: datos.nombreUsuario,
      contrasenaHash: await bcrypt.hash(datos.contrasena, 12),
      rol: datos.rol,
    });
  }

  async actualizar(actorId: number, actorRol: RolUsuario, id: number, cambios: CambiosUsuario) {
    if (actorId === id) throw new ErrorApi(400, "No se puede administrar la propia cuenta desde este módulo.");
    const actual = await this.repositorio.buscar(id);
    if (!actual || !rolesAdministrables[actorRol].includes(actual.rol)) {
      throw new ErrorApi(404, "No se encontró el usuario solicitado.");
    }
    if (cambios.rol) this.validarJerarquia(actorRol, cambios.rol);
    return this.repositorio.actualizar(id, cambios);
  }

  async cambiarEstado(actorId: number, actorRol: RolUsuario, id: number, estado: EstadoRegistro) {
    if (actorId === id) throw new ErrorApi(400, "No se puede desactivar la propia cuenta.");
    const actual = await this.repositorio.buscar(id);
    if (!actual || !rolesAdministrables[actorRol].includes(actual.rol)) {
      throw new ErrorApi(404, "No se encontró el usuario solicitado.");
    }
    return this.repositorio.cambiarEstado(id, estado);
  }

  private validarJerarquia(actorRol: RolUsuario, rolObjetivo: RolUsuario) {
    if (!rolesAdministrables[actorRol].includes(rolObjetivo)) {
      throw new ErrorApi(403, "No puede crear ni asignar usuarios con ese nivel de acceso.");
    }
  }
}
