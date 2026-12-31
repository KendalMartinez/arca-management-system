import { writeFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";

const dir = mkdtempSync(join(tmpdir(), "arca-http-"));
process.env.DATABASE_URL = "file:" + join(dir, "test.db").replaceAll("\\", "/");
for (const key of ["JWT_SECRETO", "JWT_REFRESH_SECRETO", "CONFIGURACION_SECRETO"]) {
  process.env[key] = randomBytes(32).toString("hex");
}

let codigo, server, prisma;
nodemailer.createTransport = () => ({
  verify: async () => true,
  sendMail: async ({ text }) => { codigo = text.match(/[\w-]{43}/)[0]; }
});

try {
  writeFileSync(join(dir, "test.db"), "");
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
  const { default: app } = await import("../../../dist/app.js");
  ({ prisma } = await import("../../../dist/config/prisma.js"));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  let empleado, tokenEmpleado;
  const mod = "http/administracion-seguridad/";
  const adminPrueba = {
    nombreUsuario: "admin", correo: "admin@arca.local", contrasena: "Cambiar-Arca-2026!",
  };
  const sesion = leer(mod + "autenticacion/sesion.http", adminPrueba);
  await leer("http/health.http")["GET /api/health"]();
  await comprobar("/usuarios", 401);
  await comprobar("/configuracion/smtp", 401);
  await comprobar("/inexistente", 404);
  await comprobar("/autenticacion/login", 400, null, "{");
  await comprobar("/autenticacion/login", 413, null, " ".repeat(1024 * 1024 + 1));

  await sesion["GET /api/autenticacion/estado-inicial"]();
  await sesion["POST /api/autenticacion/configuracion-inicial"]();
  const login = await sesion["iniciarSesion"]();
  await sesion["GET /api/autenticacion/sesion"]();
  await sesion["PATCH /api/autenticacion/perfil"]();
  const renovada = await sesion["renovarSesion"]();
  await comprobar("/autenticacion/refresh", 401, null, JSON.stringify({ refreshToken: login.refreshToken }));
  await sesion["POST /api/autenticacion/logout"]();
  await comprobar("/autenticacion/refresh", 401, null, JSON.stringify({ refreshToken: renovada.refreshToken }));

  const negocio = {
    nombre: "Prueba", apellidos: "Negocio", correo: "negocio@arca.local",
    nombreUsuario: "negocio", contrasena: "Prueba-" + randomBytes(16).toString("hex") + "9",
    rol: "ADMINISTRADOR_NEGOCIO",
  };
  const alta = await fetch(base + "/api/usuarios", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + login.accessToken },
    body: JSON.stringify(negocio),
  });
  assert.equal(alta.status, 201);
  const tokenNegocio = await iniciarSesion(negocio);
  await comprobar("/usuarios", 200, tokenNegocio);
  await comprobar("/configuracion/institucional", 403, tokenNegocio);

  for (const enviar of Object.values(leer(mod + "usuarios/usuarios.http", adminPrueba))) await enviar();
  // Nunca leer datos privados ni ejecutar la carga externa de Drive en las pruebas.
  const ajustes = leer(mod + "configuracion/configuracion.http", {
    academia: "Academia de prueba", direccion: "Dirección de prueba",
    ...adminPrueba,
    "telefono": "0000 0000", "correoInstitucion": "academia@example.org",
    "correoSmtp": "usuario@example.org", claveGmail: "clave-ficticia",
    "correoDrive": "usuario@example.org", oauth: "token-de-prueba-sin-validez",
  });
  for (const paso of [
    "iniciarSesion",
    "PUT /api/configuracion/institucional", "cambiarDireccion", "cambiarTelefono",
    "cambiarCorreoInstitucional", "GET /api/configuracion/institucional",
    "cambiarClaveGmail", "PUT /api/configuracion/smtp", "GET /api/configuracion/smtp", "POST /api/configuracion/smtp/probar",
    "PUT /api/configuracion/rutas", "GET /api/configuracion/rutas",
    "prepararDrive", "guardarDrive", "GET /api/configuracion/google-drive", "desvincularDrive",
    "PUT /api/configuracion/seguridad", "GET /api/configuracion/seguridad",
    "GET /api/configuracion/seguridad/eventos",
  ]) await ajustes[paso]();
  await comprobar("/configuracion/seguridad", 403, tokenNegocio);
  const admin = login.accessToken;
  async function api(method, ruta, datos, status = 200, token = admin) {
    const res = await fetch(base + "/api/" + ruta, {
      method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(datos),
    });
    assert.equal(res.status, status, method + " " + ruta);
    return res.json();
  }
  const institucion = "configuracion/institucional";
  await api("PATCH", institucion, { telefono: "1234 5678" }, 403, tokenNegocio);
  await api("PATCH", institucion, { telefono: "1234 5678" });
  const guardada = (await api("GET", institucion)).configuracion;
  assert.equal(guardada.telefono, "1234 5678");
  assert.equal(guardada.nombreAcademia, "Academia de prueba");
  assert.equal(guardada.correo, "academia@example.org");
  assert.equal(guardada.direccion, "Dirección de prueba");
  const perfil = { nombre: "Prueba", contrasenaActual: "Cambiar-Arca-2026!" };
  await api("PATCH", "autenticacion/perfil", perfil, 403, tokenNegocio);
  await api("PATCH", "autenticacion/perfil", { ...perfil, rol: "EMPLEADO" }, 400);
  const cambio = await api("PATCH", "autenticacion/perfil", perfil);
  assert.equal(cambio.usuario.nombre, perfil.nombre);
  assert.ok(!cambio.usuario.contrasenaHash);
  assert.equal((await api("GET", "configuracion/smtp")).configuracion.contrasenaConfigurada, true);
  await api("PUT", "configuracion/smtp", { usuario: "tienda@example.org" }, 400);
  const smtp = await api("PUT", "configuracion/smtp", {
    usuario: "tienda@example.org", remitente: "tienda@example.org", contrasena: "nueva-clave-ficticia",
  });
  assert.equal(smtp.configuracion.contrasenaConfigurada, true);
  assert.ok(!JSON.stringify(smtp).includes("nueva-clave-ficticia"));
  const nuevaCuenta = await api("PATCH", "configuracion/smtp", {
    usuario: "ventas@example.org", contrasena: "otra-clave-ficticia",
  });
  assert.equal(nuevaCuenta.configuracion.remitente, "ventas@example.org");
  assert.ok(!("contrasenaEnc" in nuevaCuenta.configuracion));
  await api("PUT", "configuracion/google-drive", {
    conectado: true, cuentaCorreo: "personal@example.org",
    refreshToken: "token-personal-de-prueba", carpetaId: "personal",
  });
  await api("PUT", "configuracion/google-drive", { cuentaCorreo: "tienda@example.org" }, 400);
  const empresa = await api("PATCH", "configuracion/google-drive", {
    conectado: true, cuentaCorreo: "tienda@example.org", refreshToken: "token-empresa-de-prueba",
  });
  assert.equal(empresa.configuracion.carpetaId, null);
  assert.ok(!("refreshTokenEnc" in empresa.configuracion));
  assert.equal((await api("GET", "configuracion/smtp")).configuracion.usuario, "ventas@example.org");
  const drive = await api("PUT", "configuracion/google-drive", { conectado: false, cuentaCorreo: "tienda@example.org" });
  assert.equal(drive.configuracion.cuentaCorreo, "tienda@example.org");
  assert.equal(drive.configuracion.tokenConfigurado, false);
  const { subirPrueba } = await import("../../../dist/services/drive.js");
  let cargas = 0;
  const google = async (url, opciones) => {
    if (url.includes("/about?")) return Response.json({ user: { emailAddress: "tienda@example.org" } });
    cargas++;
    assert.equal(opciones.method, "POST");
    assert.ok(opciones.body.includes("ARCA-prueba.txt"));
    return Response.json({ id: "simulado" });
  };
  await assert.rejects(subirPrueba("otra@example.org", "simulado", google), { estado: 403 });
  assert.equal(cargas, 0);
  await subirPrueba("tienda@example.org", "simulado", google);
  assert.equal(cargas, 1);
  await api("POST", "configuracion/google-drive/probar", { cuentaCorreo: "otra@example.org", accessToken: "simulado".repeat(4) }, 400);
  const rutas = await api("PUT", "configuracion/rutas", { rutaLogs: "%LOCALAPPDATA%/ARCA/Logs", rutaReportes: "%LOCALAPPDATA%/ARCA/Reportes" });
  assert.ok(rutas.configuracion.rutaLogs.endsWith("Logs"));
  await api("PUT", "configuracion/rutas", { rutaLogs: "../ruta" }, 400);
  await api("PUT", "configuracion/seguridad", { longitudMinima: 5 }, 400);
  const reglas = await api("PUT", "configuracion/seguridad", { intentosMaximos: 2, accesoMinutos: 10 });
  assert.equal(reglas.configuracion.bloqueoMinutos, 15);
  for (let i = 0; i < 2; i++) {
    await api("POST", "autenticacion/login", { identificador: negocio.nombreUsuario, contrasena: "error" }, 401);
  }
  await api("POST", "autenticacion/login", { identificador: negocio.nombreUsuario, contrasena: negocio.contrasena }, 401);
  assert.ok((await api("GET", "configuracion/seguridad/eventos")).eventos.some(e => e.evento === "ACCESO_DENEGADO"));
  const otra = await sesion["iniciarSesion"]();
  assert.equal(otra.expiresIn, 600);
  await api("POST", "autenticacion/logout-todas");
  await comprobar("/autenticacion/sesion", 401, admin);
  await comprobar("/autenticacion/sesion", 401, otra.accessToken);
  await comprobar("/autenticacion/refresh", 401, null, JSON.stringify({ refreshToken: otra.refreshToken }));
  console.log("Perfil, entrega SMTP, Drive, rutas, bloqueo y cierre global verificados");
  await sesion["iniciarSesion"]();
  await sesion["PATCH /api/autenticacion/contrasena"]();
  await sesion["POST /api/autenticacion/recuperacion"]();
  await sesion["POST /api/autenticacion/recuperacion/restablecer"]();

  async function iniciarSesion({ nombreUsuario, contrasena }) {
    const acceso = await fetch(base + "/api/autenticacion/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identificador: nombreUsuario, contrasena }),
    });
    assert.equal(acceso.status, 200);
    const { accessToken } = await acceso.json();
    assert.ok(accessToken);
    return accessToken;
  }

  async function comprobar(ruta, estado, token, body) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    const res = await fetch(base + "/api" + ruta, {
      method: body ? "POST" : "GET", headers, body,
    });
    assert.equal(res.status, estado, ruta);
    const datos = await res.json();
    if (estado >= 400) assert.ok(datos.error);
    console.log(estado, ruta);
  }

  function leer(path, valores = {}) {
    const [cabecera, ...bloques] = readFileSync(path, "utf8").trim().replaceAll("\r", "").split(/^### /m);
    const vars = Object.fromEntries([...cabecera.matchAll(/^@(\w+) = (.+)$/gm)].map(m => m.slice(1)));
    Object.assign(vars, valores, { baseUrl: base, $timestamp: String(Math.floor(Date.now() / 1000)) });
    const respuestas = {};
    function expandir(valor) {
      return valor.replace(/{{(.+?)}}/g, (_, key) => {
        if (key === "$dotenv ARCA_RESET_TOKEN") return codigo;
        if (key === "$dotenv ARCA_ADMIN_PASSWORD") return valores.contrasena;
        if (key in vars) return expandir(vars[key]);
        const [nombre, campo] = key.split(".response.body.$.");
        const dato = campo.split(".").reduce((obj, k) => obj[k], respuestas[nombre]);
        assert.ok(dato);
        return dato;
      });
    }
    const solicitudes = {};
    for (const bloque of bloques) {
      const [, metodo, ruta] = bloque.match(/^(GET|POST|PATCH|PUT) {{baseUrl}}(.*)$/m);
      const clave = bloque.match(/# @name (\w+)/)?.[1] ?? metodo + " " + ruta;
      assert.ok(!solicitudes[clave], clave);
      solicitudes[clave] = async () => {
        const [head, body] = expandir(bloque.trim()).split("\n\n");
        const [, method, url] = head.match(/^(GET|POST|PUT|PATCH) (.+)$/m);
        assert.equal(new URL(url).origin, base);
        const headers = Object.fromEntries([...head.matchAll(/^([\w-]+): (.+)$/gm)].map(m => m.slice(1)));
        const res = await fetch(url, { method, headers, body: ruta.endsWith("/recuperacion/restablecer") ? JSON.stringify({ ...JSON.parse(body), token: codigo }) : body });
        console.log(res.status, method, new URL(url).pathname);
        const data = await res.text();
        assert.ok(res.ok, data);
        const nombre = head.match(/# @name (\w+)/)?.[1];
        if (nombre) respuestas[nombre] = JSON.parse(data);
        if (nombre === "crearEmpleado") {
          empleado = JSON.parse(body);
          tokenEmpleado = await iniciarSesion(empleado);
          await comprobar("/usuarios", 403, tokenEmpleado);
          await comprobar("/configuracion/smtp", 403, tokenEmpleado);
        }
        if (nombre === "desactivarEmpleado" || nombre === "reactivarEmpleado") {
          const activo = nombre === "reactivarEmpleado";
          assert.equal(respuestas[nombre].usuario.estado, activo ? "ACTIVO" : "INACTIVO");
          await comprobar("/autenticacion/sesion", 401, tokenEmpleado);
          if (activo) {
            await comprobar("/autenticacion/sesion", 200, await iniciarSesion(empleado));
          } else {
            await comprobar("/autenticacion/login", 401, null, JSON.stringify({
              identificador: empleado.nombreUsuario, contrasena: empleado.contrasena,
            }));
          }
        }
        return respuestas[nombre];
      };
    }
    return solicitudes;
  }
} finally {
  server?.close();
  await prisma?.$disconnect();
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
