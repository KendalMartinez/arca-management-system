# Solicitudes HTTP

## Cambiar las cuentas desde React

Con el administrador creado, ejecute `npm run dev` en backend y frontend
en terminales separadas. Abra «Configurar cuentas de la empresa» e inicie
sesión como Administrador General. Cada pestaña consulta y guarda su propia
configuración por HTTP. Guarde antes de cambiar de pestaña.

- **Institución** permite actualizar los datos de contacto sin cambiar el acceso.
- **Correo SMTP** requiere una clave nueva al sustituir usuario o servidor.
  Revise el remitente y pulse «Probar SMTP guardado» después de guardar.
- **Google Drive** permite preparar otra cuenta sin token o guardar un nuevo
  refresh token obtenido externamente. El cambio descarta la carpeta y la
  credencial anteriores. El formulario no ejecuta el consentimiento OAuth.
- **Desvincular** elimina la configuración de ese servicio en ARCA.
  Revoque los permisos antiguos también en el proveedor. Antes de entregar
  el equipo retire cualquier copia privada local, incluido `.env.smtp.dpapi`.

## Configurar la instalación como Administrador General

Abra [configuracion.http](administracion-seguridad/configuracion/configuracion.http)
en REST Client. Tanto en configuracion.http como en usuarios.http, revise las
variables del encabezado y ejecute iniciarSesion en el mismo archivo.
En configuracion.http, mantenga las credenciales del encabezado sincronizadas con sesion.http y retire los datos privados antes de compartir ambos archivos. En usuarios.http, REST Client solicita la contraseña al iniciar sesión.

### Contrato HTTP para clientes

Use `Authorization: Bearer <accessToken>` después del inicio de sesión.
Los cambios de configuración requieren el rol Administrador General.

| Datos | Consulta | Edición | Campos |
| --- | --- | --- | --- |
| Perfil propio | GET /api/autenticacion/sesion | PATCH /api/autenticacion/perfil | nombre, apellidos, correo, nombreUsuario y contrasenaActual obligatoria para confirmar |
| Institución | GET /api/configuracion/institucional | PATCH /api/configuracion/institucional | nombreAcademia, telefono, correo, direccion |
| Envío de correo | GET /api/configuracion/smtp | PATCH /api/configuracion/smtp | usuario, remitente, host, puerto, seguridad, contrasena |
| Drive | GET /api/configuracion/google-drive | PATCH /api/configuracion/google-drive | cuentaCorreo, conectado, refreshToken, carpetaId, carpetaNombre |

Los PUT existentes siguen disponibles. Para actualizar parcialmente envíe solo
los campos modificados. El perfil se devuelve en `usuario` y cada configuración
en `configuracion`. Los secretos no se devuelven. Consulte `contrasenaConfigurada`
y `tokenConfigurado` para conocer su estado. El archivo `backend/.env` conserva
los secretos internos, el puerto y la conexión de arranque de la base de datos.

En una base nueva ejecute las migraciones
con `npx prisma migrate deploy` y arranque el backend con `npm run dev`.

1. Consulte el estado inicial. Si requiere configuración, cree la cuenta una vez.
   Inicie sesión en el mismo archivo. La autorización depende del rol, no del nombre.
2. Envíe solo las secciones que desee guardar. Consulte cada resultado con GET.
   Omita propiedades para conservarlas. Enviar null borra campos opcionales.
   Para cambiar su usuario, inicie sesión primero y envíe el perfil con la clave
   actual. En el próximo inicio use el nuevo identificador.
3. Gmail usa smtp.gmail.com, STARTTLS y puerto 587. Introduzca la contraseña de
   aplicación al enviar la solicitud. La prueba verifica la conexión sin enviar
   mensajes. Drive puede guardar una cuenta sin conectar. Activarlo requiere un
   token OAuth externo y guardar el token no comprueba el acceso remoto.
4. Para entregar el equipo sustituya la cuenta SMTP, el remitente y la clave en
   la misma petición, o retire las credenciales. Compruebe el nuevo SMTP.
   Revise por separado los correos de institución, perfil y Drive. Desconecte
   Drive personal y revoque las credenciales de prueba en Google. Cierre todas
   sus sesiones. Retire el archivo privado y borre el historial de REST Client
   antes de compartir el equipo. Los prompts evitan escribir claves en el archivo,
   pero el cliente puede guardar solicitudes en su historial. Escape comillas y
   barras inversas en valores introducidos como texto JSON.

Las rutas son preferencias de Windows. Se expande %LOCALAPPDATA% y se valida
el formato. Guardarlas no crea directorios ni traslada SQLite. La conexión
activa depende de DATABASE_URL. Los eventos se consultan en SQLite (últimos 100).
El bloqueo se aplica por cuenta al login. Las duraciones nuevas se aplican al
emitir tokens. El cierre global invalida accesos y renovaciones de la cuenta
autenticada. El cierre simple revoca solo el token de renovación indicado.


Esta carpeta replica la organización de `src/modules`: cada subsistema contiene
una carpeta por módulo y sus archivos `.http` para probar los endpoints.

Agregue solicitudes solamente cuando exista una ruta implementada. Para
ejecutarlas desde VS Code, use la extensión REST Client.

La solicitud `health.http` prueba el endpoint general de salud.

Los archivos de `administracion-seguridad` cubren la inicialización de la
cuenta de Administrador General, inicio/renovación/cierre de sesión, usuarios
y configuración institucional/SMTP/rutas/Google Drive. Ejecute primero la
migración de Prisma y configure los secretos del archivo `.env`. La solicitud
de inicialización se usa una sola vez; cambie los datos de ejemplo antes de
enviarla. Los archivos usan variables de respuesta REST Client para encadenar
el inicio de sesión con las solicitudes protegidas.

La recuperación de contraseña envía un código por correo y requiere una
configuración SMTP válida. La configuración de Google Drive almacena de forma
cifrada un refresh token OAuth proporcionado por quien administre la
instalación; no implementa por sí sola el flujo de autorización OAuth.

## Prueba automática local

Desde la carpeta backend, con las dependencias instaladas y el cliente Prisma
generado, ejecute el siguiente comando con Node.js 24.

~~~sh
npm test
~~~

La prueba de `tests/integracion/administracion-seguridad/rutas.test.mjs` verifica
los tres roles, la desactivación y reactivación de cuentas, las sesiones
revocadas y los errores HTTP. El comando compila
el backend y aplica las migraciones a una base SQLite temporal, inicia la API en
un puerto local libre y ejecuta los ejemplos en orden. Simula SMTP, captura el
código de recuperación y prueba el almacenamiento y borrado de credenciales
de Drive. No comprueba la entrega real ni la autorización de Google.
Al terminar elimina la base temporal.

## Orden manual en REST Client

1. Inicie la API con npm run dev y ejecute health.http.
2. En sesion.http consulte el estado inicial. Cree el administrador solo si
   requiereConfiguracion es true. Use una base de pruebas y mantenga las
   credenciales reales fuera de los archivos versionados.
3. Inicie sesión, consulte el perfil, renueve una vez y cierre con el token
   devuelto por renovarSesion. Para repetir el ciclo, inicie sesión otra vez.
4. En usuarios.http y configuracion.http ejecute primero el login de cada
   archivo. Use un correo y un nombre de usuario nuevos al repetir el alta.
   Las operaciones PUT sobrescriben datos y desconectar Drive borra el token.
5. Pruebe los cambios de contraseña al final. Para recuperar la cuenta use
   un correo accesible y SMTP configurado. Después de cambiar o restablecer
   la contraseña, actualice las credenciales de los tres archivos localmente.

## Prueba de escritura en Drive

Tras iniciar sesión como Administrador General, guarde la cuenta de Drive.
Si ya está configurada, omita la preparación que borra la conexión anterior.
En [OAuth Playground](https://developers.google.com/oauthplayground/) autorice
únicamente https://www.googleapis.com/auth/drive.file con la cuenta elegida.
Intercambie el código por tokens y use el access token en el aviso local de
«Subir ARCA-prueba.txt». No lo comparta ni use la contraseña de Gmail.
ARCA compara la cuenta solicitada, la guardada y la identificada por Google.
Cada POST exitoso crea un TXT en Mi unidad y responde con 201 y el enlace.
Esta prueba no guarda el token temporal ni activa respaldos automáticos.

## Variables locales de REST Client

En cada carpeta que contiene solicitudes HTTP, guarda la contraseña del administrador en un archivo `.env` con la variable `ARCA_ADMIN_PASSWORD`. Para restablecer la contraseña, agrega `ARCA_RESET_TOKEN` al `.env` de autenticación con el código recibido por correo. Git ignora estos archivos.
