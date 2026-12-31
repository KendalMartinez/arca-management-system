import { useState, type FormEvent } from "react";
import { configurar, solicitar, type Ajustes, type Seccion, type Sesion } from "../../../services/configuracion";

const titulos = { institucional: "Institución", smtp: "Correo SMTP", "google-drive": "Google Drive" };

export function Configuracion({ volver }: { volver: () => void }) {
  const [sesion, setSesion] = useState<Sesion>();
  const [datos, setDatos] = useState<Partial<{ [K in Seccion]: Ajustes[K] | null }>>({});
  const [seccion, setSeccion] = useState<Seccion>("smtp");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [revision, setRevision] = useState(0);
  const smtp = datos.smtp;
  const drive = datos["google-drive"];
  const institucion = datos.institucional;

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setMensaje("");
    try { await accion(); }
    catch (e) { setMensaje(e instanceof Error ? e.message : "No se pudo contactar con la API."); }
    finally { setOcupado(false); }
  }

  async function salir(actual: Sesion) {
    await solicitar("autenticacion/logout", "POST", { refreshToken: actual.refreshToken });
  }

  async function guardar(cambios: object) {
    if (!sesion) return;
    const resultado = await configurar(sesion, seccion, cambios);
    setDatos(prev => ({ ...prev, [seccion]: resultado }));
    setRevision(v => v + 1);
    setMensaje("Cambios guardados en " + titulos[seccion] + ".");
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    const valor = (campo: string) => String(campos.get(campo) ?? "").trim();
    void ejecutar(async () => {
      if (!sesion) {
        const nueva = await solicitar<Sesion>("autenticacion/login", "POST", {
          identificador: valor("identificador"), contrasena: campos.get("clave"),
        });
        try {
          if (nueva.usuario.rol !== "ADMINISTRADOR_GENERAL") throw new Error("Se requiere el rol Administrador General.");
          const [institucional, smtp, drive] = await Promise.all([
            configurar(nueva, "institucional"), configurar(nueva, "smtp"), configurar(nueva, "google-drive"),
          ]);
          setDatos({ institucional, smtp, "google-drive": drive });
          setSesion(nueva);
        } catch (e) {
          await salir(nueva);
          throw e;
        }
      } else if (seccion === "institucional") {
        await guardar({ nombreAcademia: valor("nombre"), correo: valor("correo") || null,
          telefono: valor("telefono") || null, direccion: valor("direccion") || null });
      } else if (seccion === "smtp") {
        const usuario = valor("usuario");
        const remitente = usuario !== smtp?.usuario && valor("remitente") === smtp?.remitente
          ? usuario : valor("remitente") || usuario;
        await guardar({ usuario, remitente, host: valor("host"),
          puerto: Number(valor("puerto")), seguridad: valor("seguridad"),
          ...(campos.get("clave") && { contrasena: campos.get("clave") }) });
      } else {
        const cuentaCorreo = valor("correo").toLowerCase();
        const refreshToken = valor("token");
        if (drive?.tokenConfigurado && drive.cuentaCorreo !== cuentaCorreo && !refreshToken) {
          if (!confirm("Se eliminará la conexión anterior de Drive. ¿Guardar la nueva cuenta sin conectar?")) return;
        }
        await guardar(refreshToken ? { cuentaCorreo, refreshToken, conectado: true }
          : { cuentaCorreo, conectado: drive?.cuentaCorreo === cuentaCorreo && !!drive.tokenConfigurado });
      }
    });
  }

  return <section className="welcome-card ajustes">
    <header><span className="eyebrow">ARCA / Administración</span>
      <button className="enlace" disabled={ocupado} onClick={() => {
        if (!sesion) return volver();
        void ejecutar(async () => { try { await salir(sesion); } finally { volver(); } });
      }}>{sesion ? "Cerrar sesión" : "Volver"}</button>
    </header>
    <h1>{sesion ? "Cuentas de la empresa" : "Acceso a configuración"}</h1>
    {sesion && <nav>{(Object.keys(titulos) as Seccion[]).map(k =>
      <button key={k} disabled={ocupado} aria-pressed={seccion === k}
        onClick={() => { setSeccion(k); setMensaje(""); }}>{titulos[k]}</button>)}</nav>}
    <form key={(sesion ? seccion : "login") + revision} onSubmit={enviar}>
      <fieldset disabled={ocupado}>
      {!sesion ? <>
        <p>Inicia sesión como Administrador General.</p>
        <label>Correo o usuario<input name="identificador" required autoComplete="username" /></label>
        <label>Contraseña<input type="password" name="clave" required autoComplete="current-password" /></label>
      </> : seccion === "smtp" ? <>
        <p>El correo de envío es independiente de Drive y de tu usuario de acceso.</p>
        <label>Usuario SMTP<input name="usuario" required defaultValue={smtp?.usuario ?? ""} /></label>
        <label>Remitente opcional (se restablece al cambiar de usuario)<input name="remitente" placeholder="Por defecto, el usuario SMTP"
          defaultValue={smtp?.remitente === smtp?.usuario ? "" : smtp?.remitente ?? ""} /></label>
        <label>Servidor<input name="host" required defaultValue={smtp?.host ?? "smtp.gmail.com"} /></label>
        <div className="par"><label>Puerto<input name="puerto" type="number" min="1" max="65535" required defaultValue={smtp?.puerto ?? 587} /></label>
        <label>Seguridad<select name="seguridad" defaultValue={smtp?.seguridad ?? "TLS"}>
          <option value="TLS">STARTTLS</option><option value="SSL">SSL/TLS</option>
          {smtp?.seguridad === "NONE" && <option value="NONE">Sin cifrado</option>}
        </select></label></div>
        <label>Contraseña de aplicación<input name="clave" type="password" autoComplete="new-password"
          required={!smtp?.contrasenaConfigurada} placeholder={smtp?.contrasenaConfigurada ? "Nueva clave si cambias cuenta o servidor" : ""} /></label>
      </> : seccion === "google-drive" ? <>
        <p>{drive?.tokenConfigurado ? "Credencial guardada. Acceso remoto sin verificar." : "Puedes guardar el correo y autorizar Drive más adelante."}</p>
        <label>Correo de Google Drive<input type="email" name="correo" required defaultValue={drive?.cuentaCorreo ?? ""} /></label>
        <label>Token de renovación OAuth (opcional)<input type="password" name="token" minLength={20} autoComplete="new-password" /></label>
        <small>Usa el refresh token de la nueva cuenta. El token temporal de prueba no sirve para renovar el acceso.</small>
      </> : <>
        <label>Institución<input name="nombre" required defaultValue={institucion?.nombreAcademia ?? ""} /></label>
        <label>Correo institucional<input name="correo" type="email" defaultValue={institucion?.correo ?? ""} /></label>
        <label>Teléfono<input name="telefono" defaultValue={institucion?.telefono ?? ""} /></label>
        <label>Dirección<input name="direccion" defaultValue={institucion?.direccion ?? ""} /></label>
      </>}
      <footer>
        <button className="principal">{ocupado ? "Procesando…" : sesion ? "Guardar cambios" : "Iniciar sesión"}</button>
        {sesion && seccion === "smtp" && smtp?.host && <button type="button" onClick={() => void ejecutar(async () => {
          const r = await solicitar<{ mensaje: string }>("configuracion/smtp/probar", "POST", undefined, sesion.accessToken);
          setMensaje(r.mensaje);
        })}>Probar SMTP guardado</button>}
        {sesion && seccion !== "institucional" && (seccion === "smtp" ? smtp?.usuario : drive?.cuentaCorreo) &&
          <button type="button" onClick={() => {
            if (confirm("¿Eliminar la cuenta y credencial guardadas de " + titulos[seccion] + "?")) {
              void ejecutar(() => guardar(seccion === "smtp"
                ? { usuario: null, contrasena: null, remitente: null, host: null, puerto: null }
                : { conectado: false }));
            }
          }}>Desvincular</button>}
      </footer>
      </fieldset>
    </form>
    {mensaje && <p role="status">{mensaje}</p>}
  </section>;
}
