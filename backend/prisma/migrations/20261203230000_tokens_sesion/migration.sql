CREATE TABLE "TokenSesion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "usuarioId" INTEGER NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEn" DATETIME NOT NULL,
    "revocadoEn" DATETIME,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TokenSesion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "TokenSesion_tokenHash_key" ON "TokenSesion"("tokenHash");
CREATE INDEX "TokenSesion_usuarioId_idx" ON "TokenSesion"("usuarioId");
CREATE INDEX "TokenSesion_expiraEn_idx" ON "TokenSesion"("expiraEn");
