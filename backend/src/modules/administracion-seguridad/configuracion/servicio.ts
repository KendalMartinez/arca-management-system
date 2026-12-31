import { RolUsuario } from "@prisma/client";
import type { UsuarioAutenticado } from "../../../middleware/autenticacion.js";
import { actualizarPolitica, eventos, politica } from "../seguridad.js";
import { subirPrueba } from "../../../services/drive.js";
import { isAbsolute, resolve } from "node:path";
import { cifrar } from "../../../utils/cifrado.js";
import { crearTransporteSmtp } from "../../../utils/smtp.js";
import { ErrorApi } from "../../../utils/error.js";
import { ConfiguracionRepositorio } from "./repositorio.js";

type DatosInstitucionales = ReturnType<typeof import("./validaciones.js").validarInstitucional>;
type DatosSmtp = ReturnType<typeof import("./validaciones.js").validarSmtp>;
type DatosRutas = ReturnType<typeof import("./validaciones.js").validarRutas>;
type DatosGoogleDrive = ReturnType<typeof import("./validaciones.js").validarGoogleDrive>;

export class ConfiguracionServicio {
  private readonly repositorio = new ConfiguracionRepositorio();
  private readonly actorId: number;

  constructor(actor?: UsuarioAutenticado) {
    if (!actor) throw new ErrorApi(401, "Se requiere una sesión activa.");
    if (actor.rol !== RolUsuario.ADMINISTRADOR_GENERAL) throw new ErrorApi(403, "Acceso restringido.");
    this.actorId = actor.id;
  }

  obtenerSeguridad() {
    return politica();
  }

  guardarSeguridad(datos: unknown) {
    return actualizarPolitica(datos, this.actorId);
  }

  obtenerEventos() {
    return eventos();
  }

  obtenerInstitucional() {
    return this.repositorio.obtenerInstitucional();
  }

  async guardarInstitucional(cambios: DatosInstitucionales) {
    const actual = await this.repositorio.obtenerInstitucional();
    const nombreAcademia = cambios.nombreAcademia ?? actual?.nombreAcademia;
    if (!nombreAcademia) throw new ErrorApi(400, "nombreAcademia es obligatorio para la configuración inicial.");
    return this.repositorio.guardarInstitucional({
      nombreAcademia,
      logo: cambios.logo === undefined ? actual?.logo ?? null : cambios.logo,
      telefono: cambios.telefono === undefined ? actual?.telefono ?? null : cambios.telefono,
      correo: cambios.correo === undefined ? actual?.correo ?? null : cambios.correo,
      direccion: cambios.direccion === undefined ? actual?.direccion ?? null : cambios.direccion,
      datosAdicionales: cambios.datosAdicionales === undefined
        ? actual?.datosAdicionales ?? null
        : cambios.datosAdicionales,
    });
  }

  obtenerSmtp() {
    return this.repositorio.obtenerSmtp().then((configuracion) =>
      configuracion ? this.respuestaSmtp(configuracion) : null,
    );
  }

  async guardarSmtp(cambios: DatosSmtp) {
    const actual = await this.repositorio.obtenerSmtp();
    const cambioCuenta = (cambios.usuario !== undefined && cambios.usuario !== actual?.usuario)
      || (cambios.host !== undefined && cambios.host !== actual?.host);
    if (actual?.contrasenaEnc && cambioCuenta && cambios.contrasena === undefined) {
      throw new ErrorApi(400, "Al cambiar la cuenta o servidor, envíe la nueva contraseña o null para borrarla.");
    }
    if (cambios.contrasena === "") throw new ErrorApi(400, "Indique una contraseña o null para eliminarla.");
    const configuracion = await this.repositorio.guardarSmtp({
      host: cambios.host === undefined ? actual?.host ?? null : cambios.host,
      puerto: cambios.puerto === undefined ? actual?.puerto ?? null : cambios.puerto,
      usuario: cambios.usuario === undefined ? actual?.usuario ?? null : cambios.usuario,
      contrasenaEnc: cambios.contrasena === undefined
        ? actual?.contrasenaEnc ?? null
        : cambios.contrasena === null ? null : cifrar(cambios.contrasena),
      remitente: cambios.remitente === undefined
        ? (cambios.usuario !== undefined && cambios.usuario !== actual?.usuario ? cambios.usuario : actual?.remitente ?? null)
        : cambios.remitente,
      seguridad: cambios.seguridad === undefined ? actual?.seguridad ?? null : cambios.seguridad,
    });
    return this.respuestaSmtp(configuracion);
  }

  async probarSmtp() {
    const configuracion = await this.repositorio.obtenerSmtp();
    if (!configuracion) throw new ErrorApi(503, "Configure SMTP antes de probar la conexión.");
    await crearTransporteSmtp(configuracion).verify();
    return { mensaje: "La conexión SMTP se verificó correctamente." };
  }

  obtenerRutas() {
    return this.repositorio.obtenerRutas();
  }

  async guardarRutas(cambios: DatosRutas) {
    const actual = await this.repositorio.obtenerRutas();
    for (const [campo, valor] of Object.entries(cambios)) {
      if (!valor) continue;
      const ruta = valor.replace(/^%LOCALAPPDATA%(?=[\\/]|$)/i, () => process.env.LOCALAPPDATA ?? "");
      if (!isAbsolute(ruta) || !/^[a-z]:[\\/]/i.test(ruta) || /[<>:"|?*\x00-\x1f]/.test(ruta.slice(2))) {
        throw new ErrorApi(400, "Indique una ruta local absoluta válida para " + campo);
      }
      cambios[campo as keyof DatosRutas] = resolve(ruta);
    }
    return this.repositorio.guardarRutas({
      rutaReportes: cambios.rutaReportes === undefined ? actual?.rutaReportes ?? null : cambios.rutaReportes,
      rutaLogs: cambios.rutaLogs === undefined ? actual?.rutaLogs ?? null : cambios.rutaLogs,
      rutaBaseDatos: cambios.rutaBaseDatos === undefined ? actual?.rutaBaseDatos ?? null : cambios.rutaBaseDatos,
      rutaRespaldoPredeterminada: cambios.rutaRespaldoPredeterminada === undefined
        ? actual?.rutaRespaldoPredeterminada ?? null
        : cambios.rutaRespaldoPredeterminada,
      rutaTemporalPredeterminada: cambios.rutaTemporalPredeterminada === undefined
        ? actual?.rutaTemporalPredeterminada ?? null
        : cambios.rutaTemporalPredeterminada,
    });
  }

  obtenerGoogleDrive() {
    return this.repositorio.obtenerGoogleDrive().then((configuracion) =>
      configuracion ? this.respuestaGoogleDrive(configuracion) : null,
    );
  }

  async probarDrive(correo: string, token: string) {
    const configuracion = await this.repositorio.obtenerGoogleDrive();
    if (configuracion?.cuentaCorreo !== correo) {
      throw new ErrorApi(400, "Guarde primero la cuenta de Drive indicada en la prueba.");
    }
    return subirPrueba(correo, token);
  }

  async guardarGoogleDrive(cambios: DatosGoogleDrive) {
    const actual = await this.repositorio.obtenerGoogleDrive();
    const cambiaCuenta = cambios.cuentaCorreo !== undefined && cambios.cuentaCorreo !== actual?.cuentaCorreo;
    const conectado = cambios.conectado ?? actual?.conectado ?? false;
    const cuentaCorreo = cambios.cuentaCorreo === undefined ? actual?.cuentaCorreo ?? null : cambios.cuentaCorreo;
    if (conectado && cambiaCuenta && !cambios.refreshToken) {
      throw new ErrorApi(400, "Indique el token OAuth de la nueva cuenta.");
    }
    const refreshTokenEnc = cambios.refreshToken === undefined
      ? actual?.refreshTokenEnc ?? null
      : cambios.refreshToken === null ? null : cifrar(cambios.refreshToken);
    if (conectado && (!refreshTokenEnc || !cuentaCorreo)) {
      throw new ErrorApi(400, "Para conectar Google Drive se requiere la cuenta y el refresh token OAuth.");
    }

    const configuracion = await this.repositorio.guardarGoogleDrive({
      conectado,
      cuentaCorreo: cambios.conectado === false && cambios.cuentaCorreo === undefined ? null : cuentaCorreo,
      refreshTokenEnc: conectado ? refreshTokenEnc : null,
      carpetaId: conectado
        ? cambios.carpetaId === undefined ? (cambiaCuenta ? null : actual?.carpetaId ?? null) : cambios.carpetaId
        : null,
      carpetaNombre: conectado
        ? cambios.carpetaNombre === undefined ? (cambiaCuenta ? null : actual?.carpetaNombre ?? null) : cambios.carpetaNombre
        : null,
    });
    return this.respuestaGoogleDrive(configuracion);
  }

  private respuestaSmtp(configuracion: NonNullable<Awaited<ReturnType<ConfiguracionRepositorio["obtenerSmtp"]>>>) {
    const { contrasenaEnc, ...publico } = configuracion;
    return { ...publico, contrasenaConfigurada: Boolean(contrasenaEnc) };
  }

  private respuestaGoogleDrive(
    configuracion: NonNullable<Awaited<ReturnType<ConfiguracionRepositorio["obtenerGoogleDrive"]>>>,
  ) {
    const { refreshTokenEnc, ...publico } = configuracion;
    return { ...publico, tokenConfigurado: Boolean(refreshTokenEnc) };
  }
}
