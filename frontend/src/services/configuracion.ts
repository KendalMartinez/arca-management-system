export interface Sesion {
  accessToken: string;
  refreshToken: string;
  usuario: { rol: string };
}
export interface Ajustes {
  institucional: { nombreAcademia: string; correo: string | null; telefono: string | null; direccion: string | null };
  smtp: { usuario: string | null; remitente: string | null; host: string | null; puerto: number | null; seguridad: string | null; contrasenaConfigurada: boolean };
  "google-drive": { cuentaCorreo: string | null; tokenConfigurado: boolean };
}
export type Seccion = keyof Ajustes;
export async function solicitar<T>(ruta: string, metodo: string, datos?: object, token?: string): Promise<T> {
  const respuesta = await fetch("/api/" + ruta, {
    method: metodo,
    cache: "no-store",
    headers: {
      ...(datos && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: JSON.stringify(datos),
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(respuesta.status === 401 && token
      ? "La sesión venció. Sal e inicia sesión otra vez."
      : resultado.error || "No se pudo completar la solicitud.");
  }
  return resultado;
}

export async function configurar<K extends Seccion>(sesion: Sesion, seccion: K, cambios?: object) {
  const respuesta = await solicitar<{ configuracion: Ajustes[K] | null }>(
    "configuracion/" + seccion, cambios ? "PUT" : "GET", cambios, sesion.accessToken,
  );
  return respuesta.configuracion;
}
