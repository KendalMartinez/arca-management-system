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

## Organización

- `backend/src/modules/`: módulos agrupados por subsistema y subtema.
- `backend/http/`: solicitudes de prueba organizadas con la misma estructura.
- `backend/src/routes/`, `services/`, `middleware/` y `utils/`: capas comunes
  de la API.
- `frontend/src/`: interfaz React, páginas, componentes y subsistemas.
- `electron/src/`: proceso principal y puente seguro de Electron.
- `docs/`: requerimientos, diagramas y manuales.
