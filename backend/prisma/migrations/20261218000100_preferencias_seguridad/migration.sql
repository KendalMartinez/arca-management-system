ALTER TABLE "Usuario" ADD COLUMN "intentosFallidos" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Usuario" ADD COLUMN "bloqueoHasta" DATETIME;
ALTER TABLE "Usuario" ADD COLUMN "versionSesion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ConfiguracionRutas" ADD COLUMN "rutaReportes" TEXT;
ALTER TABLE "ConfiguracionRutas" ADD COLUMN "rutaLogs" TEXT;
CREATE TABLE "PoliticaSeguridad" (
  "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
  "intentosMaximos" INTEGER NOT NULL DEFAULT 5,
  "bloqueoMinutos" INTEGER NOT NULL DEFAULT 15,
  "accesoMinutos" INTEGER NOT NULL DEFAULT 15,
  "renovacionDias" INTEGER NOT NULL DEFAULT 5,
  "recuperacionMinutos" INTEGER NOT NULL DEFAULT 60,
  "longitudMinima" INTEGER NOT NULL DEFAULT 12,
  "cierreGlobal" BOOLEAN NOT NULL DEFAULT true,
  "registrarEventos" BOOLEAN NOT NULL DEFAULT true
);
INSERT INTO "PoliticaSeguridad" ("id") VALUES (1);
CREATE TABLE "EventoSeguridad" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "usuarioId" INTEGER,
  "evento" TEXT NOT NULL,
  "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
