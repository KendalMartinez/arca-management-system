# ARCA Management System

Sistema de escritorio para la gestión académica y financiera de Academia ARCA
Formación y Capacitación. La aplicación conserva Electron y organiza la API
Express, el cliente React y los subsistemas funcionales por separado.

## Requisitos

- Node.js 20.19+ o 22.12+
- npm

## Desarrollo

Instale dependencias en cada aplicación y ejecute cada proceso en una terminal:

```powershell
cd backend
npm install
npm run dev
```

```powershell
cd frontend
npm install
npm run dev
```

La API escucha en `http://localhost:4510` por defecto. El frontend usa el proxy
de Vite para enviar las solicitudes `/api` a la API. Para cambiar el puerto,
configure `PORT` en `backend/.env`.

El esquema de la base de datos está en `backend/prisma/schema.prisma`. Consulte
[la documentación de requerimientos](./docs/requerimientos/INFORMACION_DEL_PROYECTO.md)
para conocer los roles y subsistemas.

Para configurar una instalación nueva, copie `backend/.env.ejemplo` como
`backend/.env`, genere tres secretos aleatorios distintos de al menos 32
caracteres para JWT, renovación y cifrado, y ejecute en `backend`:

```powershell
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Puede generar cada secreto con
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
No use los valores de ejemplo ni comparta los secretos.

Los endpoints y ejemplos REST Client del subsistema Administración y Seguridad
están en [`backend/http/administracion-seguridad`](./backend/http/administracion-seguridad/).

## Organización

- `backend/src/modules/`: módulos agrupados por subsistema y subtema.
- `backend/http/`: solicitudes de prueba organizadas con la misma estructura.
- `backend/src/routes/`, `services/`, `middleware/` y `utils/`: capas comunes
  de la API.
- `frontend/src/`: interfaz React, páginas, componentes y subsistemas.
- `electron/src/`: proceso principal y puente seguro de Electron.
- `docs/`: requerimientos, diagramas y manuales.
