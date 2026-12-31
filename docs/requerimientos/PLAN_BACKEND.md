# Plan de estructura y rutas de ARCA

Propuesta para desarrollar los [cuatro subsistemas](INFORMACION_DEL_PROYECTO.md#7-estructura-del-proyecto) en una sola API Express. Se mantienen Prisma, SQLite y la ejecución local. Las rutas nuevas que aparecen aquí son ejemplos de diseño.

## Dónde va cada cambio

| Cambio | Archivo responsable |
| --- | --- |
| Configurar Express, seguridad global, 404 y errores | `src/app.ts` |
| Escuchar en el puerto configurado | `src/servidor.ts` |
| Montar los cuatro subsistemas | `src/routes/api.ts` |
| Asignar un prefijo único a cada recurso | `src/modules/<subsistema>/rutas.ts` |
| Definir métodos, rutas relativas y permisos por operación | `src/modules/<subsistema>/<modulo>/rutas.ts` |
| Validar parámetros, filtros y cuerpo | `validaciones.ts` del módulo |
| Traducir solicitudes y respuestas HTTP | `controlador.ts` del módulo |
| Aplicar reglas, permisos sobre registros y transacciones | `servicio.ts` del módulo |
| Consultar y escribir con Prisma | `repositorio.ts` del módulo |
| Probar manualmente | `http/<subsistema>/<modulo>/<modulo>.http` |
| Probar automáticamente | `tests/integracion/<subsistema>/<modulo>.test.ts` |

Conservar `config/` para inicializar dependencias, `middleware/` para controles HTTP comunes, `services/` para capacidades compartidas como enviar correo y `utils/` para funciones auxiliares. Crear archivos cuando tengan una responsabilidad concreta.

## Cómo se construye una ruta

Para consultar un estudiante, Express combina tres segmentos.

| Archivo | Registro propuesto |
| --- | --- |
| `app.ts` | `app.use("/api", api)` |
| `routes/api.ts` | `api.use(gestionAcademica)` |
| `modules/gestion-academica/rutas.ts` | `rutas.use("/estudiantes", estudiantes)` |
| `modules/gestion-academica/estudiantes/rutas.ts` | `rutas.get("/:id", controlador.obtener)` |

El resultado es `GET /api/estudiantes/42`. El router de estudiantes aplica autenticación y autorización antes del controlador. Cada router de subsistema solo monta recursos con prefijo propio. Un middleware sin prefijo en ese nivel podría bloquear rutas públicas de otros grupos.

Al agregar cursos se registra `/cursos` en gestión académica. Al agregar una operación de cursos solo cambia el módulo. Mantener imports explícitos para poder localizar cada montaje y revisar conflictos.

## Contrato de la API

Conservar `/api/health`, `/api/autenticacion`, `/api/usuarios` y `/api/configuracion`, incluidos sus métodos, respuestas y permisos. Mantener la versión actual en `/api`. Si un cambio rompe compatibilidad, publicar el nuevo contrato bajo un prefijo versionado y retirar el anterior cuando se hayan actualizado los clientes.

Usar nombres en español, minúsculas, sin acentos y con guiones. Preferir colecciones en plural. Reservar las rutas anidadas para recursos que dependen de un padre. Registrar segmentos fijos antes de parámetros como `/:id`.

| Necesidad | Ruta propuesta |
| --- | --- |
| Buscar por identificación | `GET /api/estudiantes?identificacion=123` |
| Listar por páginas | `GET /api/cursos?pagina=1&limite=25` |
| Agregar un horario | `POST /api/cursos/:cursoId/horarios` |
| Finalizar o cancelar un curso | `PATCH /api/cursos/:id/estado` |
| Matricular y generar cobros | `POST /api/matriculas` |
| Registrar asistencia | `POST /api/asistencia` |
| Registrar un pago con uno o varios métodos | `POST /api/pagos` |
| Consultar el saldo de un estudiante | `GET /api/estados-cuenta/:estudianteId` |
| Administrar gastos | `GET /api/gastos`, `POST /api/gastos`, `PATCH /api/gastos/:id`, `DELETE /api/gastos/:id` |
| Consultar un reporte académico | `GET /api/reportes/academicos?cursoId=42` |
| Solicitar una restauración controlada | `POST /api/respaldos/:id/restauraciones` |

Para nuevas listas, proponer 25 registros por página, máximo 100, orden estable por identificador y respuesta con `datos`, `pagina`, `limite` y `total`. Validar filtros y límites. Conservar el formato actual de usuarios hasta acordar su migración.

## Reglas que deben proteger los módulos

- El Administrador General gestiona la configuración y el soporte. Excluirlo de las operaciones académicas y financieras. El Administrador del Negocio dirige esas operaciones.
- El Empleado puede consultar estudiantes y cursos, registrar matrículas, asistencia y pagos, consultar estados de cuenta y generar respaldos. Restringir sus reportes a los datos académicos permitidos, también al exportar o enviar por correo. Denegar gastos y restauraciones.
- Confirmar quién puede crear empleados antes de modificar la jerarquía. El servicio actual permite hacerlo a ambos administradores y los requerimientos no detallan esa operación.
- Para crear una matrícula, el servicio abre una transacción de Prisma y comparte el cliente transaccional con las operaciones de matrícula y cobros. Si falla un cobro, revertir todo. Probar también que un reintento no duplique la matrícula.
- Mantener errores JSON con el campo `error`. Distinguir datos inválidos (400), sesión inválida (401), falta de permisos (403), recurso inexistente (404) y conflicto (409). Resolver conflictos de unicidad según el recurso. El mensaje actual de correo o usuario duplicado solo corresponde a usuarios.

## Implementación por etapas

1. **Conservar el comportamiento actual.** Ejecutar `npm test` desde backend. Registrar métodos, rutas y respuestas. Añadir pruebas de 401, 403, rutas desconocidas y rechazo de tokens de renovación ya usados.
2. **Separar el registro de rutas.** Extraer el router de administración y el agregador de API. Mantener salud pública, el 404 después de las rutas y el manejador de errores al final. Repetir las pruebas sin editar las URL de los ejemplos existentes.
3. **Usar estudiantes como primer módulo completo.** Implementar alta, consulta, búsqueda y edición. Comprobar los permisos de los tres roles, identificación duplicada y paginación. Separar las pruebas por módulo para evitar depender de la posición de cada solicitud en el archivo HTTP.
4. **Completar los flujos relacionados.** Implementar cursos y horarios, conceptos de cobro, matrículas con cobros, asistencia, pagos y gastos. Probar las transacciones y los saldos con pagos parciales y multimétodo.
5. **Cerrar con reportes y respaldos.** Verificar permisos sobre datos exportados y probar la restauración en una base aislada. Validar SMTP y Drive por separado con cuentas de prueba.

Un módulo queda listo cuando su ruta se encuentra en un único lugar, sus permisos se prueban por rol, sus ejemplos HTTP funcionan y las pruebas de los módulos existentes siguen pasando.
