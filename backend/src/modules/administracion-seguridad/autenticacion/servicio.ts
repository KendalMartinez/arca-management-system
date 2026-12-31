import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { RolUsuario } from "@prisma/client";
import { ErrorApi } from "../../../utils/error.js";
import { crearTransporteSmtp } from "../../../utils/smtp.js";
import {
  firmarTokenAcceso,
  type UsuarioAutenticado,
} from "../../../middleware/autenticacion.js";
import { AutenticacionRepositorio } from "./repositorio.js";
import { validarContrasena } from "../../../utils/validaciones.js";

import { politica, registrar } from "../seguridad.js";

function secretoRefresh(): string {
  const secreto = process.env.JWT_REFRESH_SECRETO;
  if (!secreto || secreto.length < 32 || secreto.startsWith("REEMPLAZAR_")) {
    throw new ErrorApi(503, "Configure un JWT_REFRESH_SECRETO seguro de al menos 32 caracteres.");
  }
  return secreto;
}

function respuestaUsuario(usuario: {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  nombreUsuario: string;
  rol: RolUsuario;
  estado: string;
  ultimoInicioSesion: Date | null;
  creadoEn: Date;
}) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    apellidos: usuario.apellidos,
    correo: usuario.correo,
    nombreUsuario: usuario.nombreUsuario,
    rol: usuario.rol,
    estado: usuario.estado,
    ultimoInicioSesion: usuario.ultimoInicioSesion,
    creadoEn: usuario.creadoEn,
  };
}

export class AutenticacionServicio {
  constructor(private readonly repositorio = new AutenticacionRepositorio()) {}

  requiereConfiguracionInicial() {
    return this.repositorio.requiereConfiguracionInicial();
  }

  async configurarAdministrador(datos: {
    nombre: string;
    apellidos: string;
    correo: string;
    nombreUsuario: string;
    contrasena: string;
  }) {
    validarContrasena(datos.contrasena, (await politica()).longitudMinima);
    const usuario = await this.repositorio.crearPrimerAdministrador({
      nombre: datos.nombre,
      apellidos: datos.apellidos,
      correo: datos.correo,
      nombreUsuario: datos.nombreUsuario,
      contrasenaHash: await bcrypt.hash(datos.contrasena, 12),
      rol: RolUsuario.ADMINISTRADOR_GENERAL,
    });
    if (!usuario) {
      throw new ErrorApi(409, "La configuración inicial ya fue realizada.");
    }
    return respuestaUsuario(usuario);
  }

  async iniciarSesion(identificador: string, contrasena: string) {
    const usuario = await this.repositorio.buscarPorCorreo(identificador.toLowerCase())
      ?? await this.repositorio.buscarPorNombreUsuario(identificador);
    const reglas = await politica();
    const bloqueado = usuario?.bloqueoHasta && usuario.bloqueoHasta > new Date();
    if (!usuario || usuario.estado !== "ACTIVO" || bloqueado || !(await bcrypt.compare(contrasena, usuario.contrasenaHash))) {
      if (usuario?.estado === "ACTIVO" && !bloqueado) {
        await this.repositorio.registrarFallo(usuario.id, reglas.intentosMaximos, reglas.bloqueoMinutos);
      }
      await registrar("ACCESO_DENEGADO", usuario?.id);
      throw new ErrorApi(401, "Las credenciales no son válidas.");
    }

    const actualizado = await this.repositorio.registrarInicioSesion(usuario.id);
    const tokens = await this.crearSesion(actualizado);
    await registrar("INICIO_SESION", usuario.id);
    return { ...tokens, usuario: respuestaUsuario(actualizado) };
  }

  async renovarSesion(refreshToken: string) {
    const payload = this.verificarRefresh(refreshToken);
    const id = Number(payload.sub);
    const sesion = await this.repositorio.buscarSesion(refreshToken);
    if (
      !sesion ||
      sesion.usuarioId !== id ||
      sesion.revocadoEn ||
      sesion.expiraEn <= new Date() ||
      sesion.usuario.estado !== "ACTIVO"
    ) {
      throw new ErrorApi(401, "La sesión de renovación expiró o fue revocada.");
    }

    const nuevos = await this.crearTokens(sesion.usuario);
    const rotada = await this.repositorio.rotarSesion(
      sesion.id,
      id,
      refreshToken,
      nuevos.refreshToken,
      new Date(Date.now() + nuevos.renovacionDias * 86400000),
    );
    if (!rotada) throw new ErrorApi(401, "La sesión ya fue renovada o revocada.");
    return nuevos;
  }

  async cerrarSesion(refreshToken: string) {
    const payload = this.verificarRefresh(refreshToken);
    const revocada = await this.repositorio.revocarSesion(refreshToken);
    if (revocada.count) await registrar("CIERRE_SESION", Number(payload.sub));
  }

  async cerrarTodas(id: number) {
    if (!(await politica()).cierreGlobal) throw new ErrorApi(403, "Cierre global deshabilitado.");
    await this.repositorio.cerrarTodas(id);
    await registrar("CIERRE_GLOBAL", id);
    return { mensaje: "Todas las sesiones se cerraron." };
  }

  async editarPerfil(id: number, clave: string, datos: { nombre?: string; apellidos?: string; correo?: string; nombreUsuario?: string }) {
    const usuario = await this.repositorio.buscarUsuarioActivo(id);
    if (usuario?.rol !== RolUsuario.ADMINISTRADOR_GENERAL) throw new ErrorApi(403, "Acceso restringido.");
    if (!(await bcrypt.compare(clave, usuario.contrasenaHash))) throw new ErrorApi(401, "Contraseña incorrecta.");
    const actualizado = await this.repositorio.actualizarPerfil(id, datos);
    await registrar("CAMBIO_PERFIL", id);
    return respuestaUsuario(actualizado);
  }

  obtenerPerfil(usuarioId: number) {
    return this.repositorio.buscarUsuarioActivo(usuarioId).then((usuario) => {
      if (!usuario) throw new ErrorApi(404, "No se encontró la cuenta activa.");
      return respuestaUsuario(usuario);
    });
  }

  async cambiarContrasena(usuarioId: number, actual: string, nueva: string) {
    validarContrasena(nueva, (await politica()).longitudMinima);
    const usuario = await this.repositorio.buscarUsuarioActivo(usuarioId);
    if (!usuario || !(await bcrypt.compare(actual, usuario.contrasenaHash))) {
      throw new ErrorApi(401, "La contraseña actual no es válida.");
    }
    if (actual === nueva) throw new ErrorApi(400, "La contraseña nueva debe ser diferente.");
    await this.repositorio.cambiarContrasena(usuarioId, await bcrypt.hash(nueva, 12));
    await registrar("CAMBIO_CONTRASENA", usuarioId);
    return { mensaje: "Contraseña actualizada; vuelva a iniciar sesión." };
  }

  async solicitarRecuperacion(correo: string) {
    const smtp = await this.repositorio.obtenerSmtp();
    if (!smtp?.host || !smtp.puerto) {
      throw new ErrorApi(503, "La recuperación requiere que SMTP esté configurado.");
    }

    const usuario = await this.repositorio.buscarPorCorreo(correo.toLowerCase());
    if (!usuario || usuario.estado !== "ACTIVO") {
      return { mensaje: "Si existe una cuenta activa para ese correo, recibirá instrucciones." };
    }

    const token = randomBytes(32).toString("base64url");
    const expiraEn = new Date(Date.now() + (await politica()).recuperacionMinutos * 60000);
    await this.repositorio.crearTokenRecuperacion(usuario.id, token, expiraEn);
    const transporter = crearTransporteSmtp(smtp);
    await transporter.sendMail({
      from: smtp.remitente || smtp.usuario || "no-reply@localhost",
      to: usuario.correo,
      subject: "Recuperación de contraseña - Academia ARCA",
      text: `Use este código de recuperación en la aplicación: ${token}\nVence el ${expiraEn.toISOString()}.`,
    });
    return { mensaje: "Si existe una cuenta activa para ese correo, recibirá instrucciones." };
  }

  async restablecerContrasena(token: string, nueva: string) {
    validarContrasena(nueva, (await politica()).longitudMinima);
    const registro = await this.repositorio.buscarTokenRecuperacion(token);
    if (!registro || registro.usado || registro.expiraEn <= new Date() || registro.usuario.estado !== "ACTIVO") {
      throw new ErrorApi(400, "El código de recuperación no es válido o expiró.");
    }
    const actualizado = await this.repositorio.restablecerContrasena(
      registro.usuarioId,
      registro.id,
      await bcrypt.hash(nueva, 12),
    );
    if (!actualizado) throw new ErrorApi(400, "El código de recuperación ya fue utilizado.");
    await registrar("RESTABLECIMIENTO", registro.usuarioId);
    return { mensaje: "Contraseña restablecida; inicie sesión con la nueva contraseña." };
  }

  private async crearTokens(usuario: UsuarioAutenticado & { versionSesion: number }) {
    const { accesoMinutos, renovacionDias } = await politica();
    const refreshToken = jwt.sign(
      { tipo: "refresh", jti: randomUUID(), rol: usuario.rol },
      secretoRefresh(),
      {
        subject: String(usuario.id),
        expiresIn: renovacionDias * 86400,
        issuer: "arca-management-api",
        audience: "arca-management-client",
      },
    );
    return {
      accessToken: firmarTokenAcceso(usuario, accesoMinutos * 60),
      refreshToken,
      tokenType: "Bearer",
      expiresIn: accesoMinutos * 60,
      renovacionDias,
    };
  }

  private async crearSesion(usuario: UsuarioAutenticado & { versionSesion: number }) {
    const tokens = await this.crearTokens(usuario);
    await this.repositorio.crearSesion(
      usuario.id,
      tokens.refreshToken,
      new Date(Date.now() + tokens.renovacionDias * 86400000),
    );
    return tokens;
  }

  private verificarRefresh(token: string): JwtPayload {
    const secreto = secretoRefresh();
    try {
      const payload = jwt.verify(token, secreto, {
        issuer: "arca-management-api",
        audience: "arca-management-client",
      }) as JwtPayload;
      if (payload.tipo !== "refresh" || !payload.sub) throw new Error("Tipo inválido");
      return payload;
    } catch (error) {
      if (error instanceof ErrorApi) throw error;
      throw new ErrorApi(401, "El token de renovación no es válido.");
    }
  }
}
