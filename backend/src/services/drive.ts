import { randomUUID } from "node:crypto";
import { ErrorApi } from "../utils/error.js";

export async function subirPrueba(correo: string, token: string, transporte = fetch) {
  const headers = { Authorization: "Bearer " + token };
  const opciones = { redirect: "error", signal: AbortSignal.timeout(20000) } as const;
  try {
    const perfil = await transporte("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)", {
      ...opciones, headers,
    });
    if (!perfil.ok) throw new ErrorApi(502, "Google rechazó el acceso. Revise el token y el permiso drive.file.");
    const cuenta = await perfil.json() as { user?: { emailAddress?: string } };
    if (cuenta.user?.emailAddress?.toLowerCase() !== correo.toLowerCase()) {
      throw new ErrorApi(403, "La cuenta de Google no coincide con la configurada. No se subió el archivo.");
    }
    const limite = randomUUID();
    const body = [
      "--" + limite, "Content-Type: application/json; charset=UTF-8", "",
      JSON.stringify({ name: "ARCA-prueba.txt", mimeType: "text/plain" }),
      "--" + limite, "Content-Type: text/plain; charset=UTF-8", "",
      "ARCA Management System\nPrueba de escritura en Google Drive.\nEste archivo no contiene datos de usuarios ni credenciales.\n",
      "--" + limite + "--", "",
    ].join("\r\n");
    const resultado = await transporte("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
      ...opciones, method: "POST", body,
      headers: { ...headers, "Content-Type": "multipart/related; boundary=" + limite },
    });
    if (!resultado.ok) throw new ErrorApi(502, "Google no confirmó la carga. Revise el permiso drive.file.");
    return await resultado.json();
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    throw new ErrorApi(502, "No se pudo confirmar el resultado. Revise Drive antes de repetir.");
  }
}
