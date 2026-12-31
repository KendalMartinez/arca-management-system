# Informacion del proyecto - Academia ARCA

## 1. Identificacion general

- **Proyecto:** Sistema de gestion academica y financiera para Academia ARCA Formacion y Capacitacion.
- **Tipo de solucion:** Aplicacion de escritorio orientada a Windows.
- **Tecnologias principales:** Electron, Node.js, Express, API REST, React, Prisma y SQLite.
- **Institucion:** Academia ARCA Formacion y Capacitacion, Turrialba, Costa Rica.
- **Fecha del documento de requisitos:** 02/12/2026.
- **Plazo estimado:** 6 meses a partir del 04/12/2026, sujeto a cambios y a las condiciones del TCU.

## 2. Objetivo

Centralizar la administracion academica, administrativa y financiera de la academia. El sistema reemplazara el manejo disperso realizado mediante hojas de calculo y dispositivos personales.

La aplicacion permitira administrar usuarios, cursos, horarios, estudiantes, matriculas, asistencia, conceptos de cobro, pagos, gastos, reportes y respaldos.

## 3. Usuarios del sistema

### Administrador General

- Configura la informacion institucional.
- Administra la configuracion SMTP.
- Configura rutas locales y temporales.
- Configura Google Drive.
- Crea y administra al Administrador del Negocio.
- Puede realizar respaldos durante soporte o instalacion tecnica.
- Puede restaurar respaldos durante soporte o instalacion tecnica.
- No participa en operaciones academicas, administrativas o financieras del negocio.

### Administrador del Negocio

- Dirige las operaciones academicas y financieras.
- Administra cursos, horarios, estudiantes, matriculas y asistencia.
- Administra conceptos de cobro, pagos y metodos de pago.
- Administra gastos y categorias.
- Genera reportes academicos y financieros.
- Genera y consulta respaldos segun sus permisos.

### Empleado

- Realiza operaciones diarias autorizadas.
- Consulta cursos y estudiantes.
- Registra matriculas y asistencia.
- Registra pagos y consulta estados de cuenta.
- Genera reportes academicos permitidos.
- Puede generar respaldos locales, externos o en Google Drive.
- No administra gastos ni puede incluir ganancias, perdidas o gastos en sus reportes.

## 4. Subsistemas funcionales

### 4.1 Administracion y Seguridad

- Inicio, cierre y recuperacion de sesion.
- Cambio de contrasena.
- Gestion de usuarios por jerarquia.
- Activacion y desactivacion de cuentas.
- Configuracion institucional.
- Configuracion SMTP.
- Configuracion de rutas locales.
- Configuracion de Google Drive.

### 4.2 Gestion Academica

- Creacion, modificacion y consulta de cursos.
- Finalizacion y cancelacion de cursos.
- Configuracion de uno o varios horarios por curso.
- Registro, consulta y modificacion de estudiantes.
- Busqueda de estudiantes por identificacion.
- Matriculas y asignacion automatica de conceptos de cobro.
- Registro y consulta de asistencia.

### 4.3 Gestion Financiera

- Creacion y modificacion de conceptos de cobro.
- Ajustes de cobros por estudiante.
- Pagos completos, parciales y multimétodo.
- Consulta de estados de cuenta y saldos.
- Administracion de metodos de pago.
- Registro, consulta, modificacion y eliminacion de gastos.
- Administracion de categorias de gasto.

### 4.4 Reportes y Respaldos

- Reportes por curso.
- Reportes generales.
- Exportacion a Excel `.xlsx`.
- Exportacion a PDF.
- Envio de reportes por correo.
- Respaldos locales.
- Respaldos en dispositivos externos.
- Respaldos en Google Drive.
- Consulta y restauracion controlada de respaldos.

## 5. Requerimientos no funcionales

- Las contrasenas se almacenaran con bcrypt.
- La autenticacion utilizara JWT:
  - Access Token: 15 minutos.
  - Refresh Token: 5 dias.
- Las rutas, pantallas y operaciones validaran el rol y los permisos.
- El backend utilizara controladores, servicios, repositorios, rutas, validaciones y middlewares.
- La persistencia utilizara SQLite mediante Prisma ORM.
- Las operaciones principales funcionaran sin Internet.
- El correo y Google Drive requeriran Internet.
- La interfaz sera comprensible para usuarios con conocimientos informaticos basicos.
- Las relaciones entre matrículas, cobros, pagos y gastos deberan mantenerse consistentes.
- Una restauracion debe recuperar los datos y la configuracion almacenada en la base.

## 6. Restricciones

- El sistema sera exclusivo para una sola academia.
- No implementara multiples sucursales ni tiendas.
- El sistema operativo principal sera Windows.
- Se utilizara Electron, Node.js, Express, API REST, Prisma y SQLite.
- Los respaldos no requieren una programación automatica.
- Las funciones fuera del alcance deben considerarse solicitudes nuevas.

## 7. Estructura del proyecto

```text
arca-management-system/
  backend/
    http/
      administracion-seguridad/
        autenticacion/
        configuracion/
        usuarios/
      gestion-academica/
        asistencia/
        cursos/
        estudiantes/
        matriculas/
      gestion-financiera/
        conceptos-cobro/
        gastos/
        pagos/
      reportes-respaldos/
        reportes/
        respaldos/
      health.http
    prisma/
      schema.prisma
    src/
      app.ts
      servidor.ts
      config/
      middleware/
      modules/
        administracion-seguridad/
          rutas.ts
          autenticacion/
          configuracion/
          usuarios/
        gestion-academica/
          asistencia/
          cursos/
          estudiantes/
          matriculas/
        gestion-financiera/
          conceptos-cobro/
          gastos/
          pagos/
        reportes-respaldos/
          reportes/
          respaldos/
      routes/
        api.ts
      services/
      utils/
    tests/integracion/administracion-seguridad/
      rutas.test.mjs
    package.json
    tsconfig.json
  frontend/
    src/
      App.tsx
      main.tsx
      assets/
      components/
      layouts/
      pages/
        inicio/
      services/
      hooks/
      routes/
      types/
      subsistemas/
    package.json
    vite.config.ts
  docs/
    requerimientos/
      INFORMACION_DEL_PROYECTO.md
    diagramas/
    manuales/
  electron/
    src/
      main.ts
      preload.ts
```

En Administración y Seguridad, `app.ts` monta `/api` y `routes/api.ts` registra
el subsistema. El archivo `modules/administracion-seguridad/rutas.ts` asigna
los prefijos de autenticación, usuarios y configuración. Cada módulo define
sus operaciones y permisos. Para agregar un recurso al subsistema basta con
montar su router en el archivo del subsistema. Consulte el
[plan de rutas](PLAN_BACKEND.md) y las [pruebas HTTP](../../backend/http/README.md).

Los módulos del backend conservan los subtemas funcionales dentro de sus
grupos (por ejemplo, asistencia, conceptos de cobro y respaldos). Cada módulo
del backend puede incluir:

- `rutas.ts`
- `controlador.ts`
- `servicio.ts`
- `repositorio.ts`
- `validaciones.ts`

## 8. Modelo Prisma

El esquema de base de datos se encuentra en
[backend/prisma/schema.prisma](../../backend/prisma/schema.prisma).

### Entidades principales

- `Usuario`
- `TokenRecuperacion`
- `ConfiguracionInstitucional`
- `ConfiguracionSmtp`
- `ConfiguracionRutas`
- `ConfiguracionGoogleDrive`
- `Curso`
- `HorarioCurso`
- `Estudiante`
- `Matricula`
- `Asistencia`
- `ConceptoCobro`
- `ConceptoAsignado`
- `MetodoPago`
- `Pago`
- `DetallePago`
- `PagoAplicado`
- `CategoriaGasto`
- `Gasto`
- `Respaldo`

### Relaciones principales

- Un curso tiene muchos horarios y matriculas.
- Un curso tiene muchos conceptos de cobro y gastos.
- Un estudiante puede tener muchas matriculas.
- Una matricula pertenece a un estudiante y a un curso.
- Una matricula puede tener conceptos asignados, pagos y asistencias.
- Un concepto general pertenece a un curso.
- Un concepto asignado pertenece a una matricula y conserva el monto y el estado al momento de la asignacion.
- Un pago puede dividirse entre varios metodos.
- Un pago puede aplicarse a uno o varios conceptos asignados.
- Un gasto pertenece a un curso, una categoria y un usuario.
- Un respaldo pertenece al usuario que lo genero.
- Los metodos y categorias desactivadas se conservan mediante relaciones historicas.

## 9. Estados definidos

### Cursos

- `PROGRAMADO`
- `ACTIVO`
- `FINALIZADO`
- `CANCELADO`

### Matriculas

- `ACTIVA`
- `ANULADA`
- `FINALIZADA`

### Asistencia

- `PRESENTE`
- `AUSENTE`
- `TARDE`
- `JUSTIFICADA`

### Conceptos asignados

- `PENDIENTE`
- `PARCIAL`
- `PAGADO`
- `VENCIDO`

### Respaldos

- `EXITOSO`
- `FALLIDO`

### Tipo de respaldo

- `LOCAL`
- `DISPOSITIVO_EXTERNO`
- `GOOGLE_DRIVE`

## 10. Flujo de matricula y cobro

1. Buscar o registrar al estudiante.
2. Seleccionar el curso.
3. Crear la matricula.
4. Copiar los conceptos de cobro activos del curso.
5. Crear los conceptos asignados con su propio monto y saldo inicial.
6. Registrar pagos contra uno o varios conceptos asignados.
7. Actualizar el monto pagado y el saldo pendiente.
8. Cambiar el estado a pendiente, parcial, pagado o vencido.

Este modelo conserva los montos historicos: modificar un concepto general no modifica automaticamente los conceptos ya asignados a estudiantes.

## 11. Reglas financieras

- Un pago completo debe igualar el saldo pendiente aplicado.
- Un pago parcial debe reducir el saldo pendiente.
- El total de los metodos de un pago debe coincidir con el monto aplicado.
- Los metodos desactivados no se usarán en pagos nuevos.
- Los metodos utilizados antes deben seguir visibles en el historial.
- Las categorias desactivadas deben conservarse en los registros historicos.
- Modificar o eliminar un concepto asignado solo afecta al estudiante correspondiente.
- Los registros historicos de matricula, asistencia, pago y gasto se conservaran.

## 12. Seguridad y auditoria

- Las contrasenas nunca se almacenaran en texto plano.
- Los tokens de recuperacion se guardaran mediante su hash.
- Las credenciales SMTP y los tokens OAuth se almacenaran cifrados o protegidos por la solucion de configuracion.
- Las operaciones registraran el usuario que realizo pagos, gastos y respaldos.
- Las rutas, servicios y pantallas deben validar permisos por rol.
- Se aplicaran relaciones restrictivas para evitar eliminar informacion historica activa.

### Reglas implementadas en Administración y Seguridad

- La inicialización crea un único Administrador General cuando no existen usuarios.
- El Administrador General administra Administradores del Negocio y Empleados;
  el Administrador del Negocio administra Empleados. Ningún rol puede elevar
  su propio nivel ni administrar su propia cuenta desde el módulo de usuarios.
- Las cuentas se desactivan en lugar de eliminarse; su desactivación revoca los
  refresh tokens. Los access tokens expiran a los 15 minutos.
- Los refresh tokens JWT expiran a los 5 días, se almacenan mediante hash y se
  rotan al renovar la sesión.
- La configuración SMTP y el refresh token de Google Drive se cifran con
  `CONFIGURACION_SECRETO`; sus valores nunca se devuelven en las respuestas API.
- La recuperación de contraseña envía un código de un solo uso por SMTP, válido
  por una hora. Google Drive requiere un refresh token OAuth previamente
  obtenido; el backend no realiza el flujo OAuth.
- La contraseña requiere al menos 12 caracteres, una mayúscula, una minúscula y
  un número.

### Ajustes del Administrador General por HTTP

La [guía HTTP](../../backend/http/README.md) describe el perfil propio y el
cambio de cuenta SMTP. La edición del perfil requiere la contraseña actual y
excluye rol y estado. El módulo de usuarios sigue reservado a subordinados.

Los plazos y mínimos anteriores son valores iniciales. En
`/api/configuracion/seguridad` se pueden modificar los intentos (1–20),
bloqueo (1–1440 minutos), acceso (1–60 minutos), renovación (1–30 días),
recuperación (1–60 minutos), longitud mínima (12–72), cierre global y eventos.
Se inicia con cinco intentos, bloqueo de quince minutos y ambas opciones
activadas. El límite de bcrypt es de 72 bytes.

## 13. Pendientes

- Completar la interfaz React y la integración con Electron.
- Implementar el resto de los subsistemas.
- Ampliar las pruebas con casos de permisos, errores y expiración de tokens.
- Validar la entrega SMTP y la integración con Google Drive con cuentas de prueba.
- Confirmar la versión mínima de Windows.

Las solicitudes del backend y la prueba de integración local se describen en
[Solicitudes HTTP](../../backend/http/README.md).
