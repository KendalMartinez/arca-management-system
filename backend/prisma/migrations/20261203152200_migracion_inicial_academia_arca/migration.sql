-- CreateTable
CREATE TABLE "Usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "nombreUsuario" TEXT NOT NULL,
    "contrasenaHash" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "ultimoInicioSesion" DATETIME,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TokenRecuperacion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "usuarioId" INTEGER NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEn" DATETIME NOT NULL,
    "usado" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TokenRecuperacion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConfiguracionInstitucional" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "nombreAcademia" TEXT NOT NULL,
    "logo" TEXT,
    "telefono" TEXT,
    "correo" TEXT,
    "direccion" TEXT,
    "datosAdicionales" TEXT,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ConfiguracionSmtp" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "host" TEXT,
    "puerto" INTEGER,
    "usuario" TEXT,
    "contrasenaEnc" TEXT,
    "remitente" TEXT,
    "seguridad" TEXT,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ConfiguracionRutas" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "rutaBaseDatos" TEXT,
    "rutaRespaldoPredeterminada" TEXT,
    "rutaTemporalPredeterminada" TEXT,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ConfiguracionGoogleDrive" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "conectado" BOOLEAN NOT NULL DEFAULT false,
    "cuentaCorreo" TEXT,
    "refreshTokenEnc" TEXT,
    "carpetaId" TEXT,
    "carpetaNombre" TEXT,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Curso" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "fechaInicio" DATETIME NOT NULL,
    "fechaFinalizacion" DATETIME,
    "cupo" INTEGER NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'PROGRAMADO',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "HorarioCurso" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cursoId" INTEGER NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFin" TEXT NOT NULL,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "HorarioCurso_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Estudiante" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "identificacion" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "telefono" TEXT,
    "correo" TEXT,
    "direccion" TEXT,
    "observaciones" TEXT,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Matricula" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estudianteId" INTEGER NOT NULL,
    "cursoId" INTEGER NOT NULL,
    "fechaMatricula" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVA',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "Matricula_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Matricula_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Asistencia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "matriculaId" INTEGER NOT NULL,
    "estudianteId" INTEGER NOT NULL,
    "cursoId" INTEGER NOT NULL,
    "fecha" DATETIME NOT NULL,
    "sesion" TEXT,
    "estado" TEXT NOT NULL,
    "observacion" TEXT,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "Asistencia_matriculaId_fkey" FOREIGN KEY ("matriculaId") REFERENCES "Matricula" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Asistencia_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Asistencia_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConceptoCobro" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cursoId" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "monto" DECIMAL NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "ConceptoCobro_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConceptoAsignado" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "matriculaId" INTEGER NOT NULL,
    "conceptoCobroId" INTEGER,
    "nombre" TEXT NOT NULL,
    "montoOriginal" DECIMAL NOT NULL,
    "montoPagado" DECIMAL NOT NULL DEFAULT 0,
    "saldoPendiente" DECIMAL NOT NULL,
    "fechaVencimiento" DATETIME,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "ajuste" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "ConceptoAsignado_matriculaId_fkey" FOREIGN KEY ("matriculaId") REFERENCES "Matricula" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConceptoAsignado_conceptoCobroId_fkey" FOREIGN KEY ("conceptoCobroId") REFERENCES "ConceptoCobro" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MetodoPago" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Pago" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "matriculaId" INTEGER NOT NULL,
    "registradoPorId" INTEGER NOT NULL,
    "monto" DECIMAL NOT NULL,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referencia" TEXT,
    "observacion" TEXT,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "Pago_matriculaId_fkey" FOREIGN KEY ("matriculaId") REFERENCES "Matricula" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Pago_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DetallePago" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pagoId" INTEGER NOT NULL,
    "metodoPagoId" INTEGER NOT NULL,
    "monto" DECIMAL NOT NULL,
    "referencia" TEXT,
    CONSTRAINT "DetallePago_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "Pago" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DetallePago_metodoPagoId_fkey" FOREIGN KEY ("metodoPagoId") REFERENCES "MetodoPago" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PagoAplicado" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pagoId" INTEGER NOT NULL,
    "conceptoAsignadoId" INTEGER NOT NULL,
    "montoAplicado" DECIMAL NOT NULL,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PagoAplicado_pagoId_fkey" FOREIGN KEY ("pagoId") REFERENCES "Pago" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PagoAplicado_conceptoAsignadoId_fkey" FOREIGN KEY ("conceptoAsignadoId") REFERENCES "ConceptoAsignado" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CategoriaGasto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nombre" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Gasto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cursoId" INTEGER NOT NULL,
    "categoriaId" INTEGER NOT NULL,
    "registradoPorId" INTEGER NOT NULL,
    "fecha" DATETIME NOT NULL,
    "monto" DECIMAL NOT NULL,
    "detalle" TEXT NOT NULL,
    "observacion" TEXT,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" DATETIME NOT NULL,
    CONSTRAINT "Gasto_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Gasto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "CategoriaGasto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Gasto_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Respaldo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "generadoPorId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "nombreArchivo" TEXT NOT NULL,
    "ruta" TEXT,
    "tamanoBytes" INTEGER,
    "estado" TEXT NOT NULL,
    "detalleError" TEXT,
    "creadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Respaldo_generadoPorId_fkey" FOREIGN KEY ("generadoPorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_nombreUsuario_key" ON "Usuario"("nombreUsuario");

-- CreateIndex
CREATE UNIQUE INDEX "TokenRecuperacion_tokenHash_key" ON "TokenRecuperacion"("tokenHash");

-- CreateIndex
CREATE INDEX "TokenRecuperacion_usuarioId_idx" ON "TokenRecuperacion"("usuarioId");

-- CreateIndex
CREATE INDEX "TokenRecuperacion_expiraEn_idx" ON "TokenRecuperacion"("expiraEn");

-- CreateIndex
CREATE UNIQUE INDEX "Curso_nombre_key" ON "Curso"("nombre");

-- CreateIndex
CREATE INDEX "HorarioCurso_cursoId_idx" ON "HorarioCurso"("cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "Estudiante_identificacion_key" ON "Estudiante"("identificacion");

-- CreateIndex
CREATE INDEX "Matricula_cursoId_idx" ON "Matricula"("cursoId");

-- CreateIndex
CREATE INDEX "Matricula_estudianteId_idx" ON "Matricula"("estudianteId");

-- CreateIndex
CREATE UNIQUE INDEX "Matricula_estudianteId_cursoId_key" ON "Matricula"("estudianteId", "cursoId");

-- CreateIndex
CREATE INDEX "Asistencia_cursoId_fecha_idx" ON "Asistencia"("cursoId", "fecha");

-- CreateIndex
CREATE INDEX "Asistencia_estudianteId_fecha_idx" ON "Asistencia"("estudianteId", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Asistencia_matriculaId_fecha_sesion_key" ON "Asistencia"("matriculaId", "fecha", "sesion");

-- CreateIndex
CREATE INDEX "ConceptoCobro_cursoId_idx" ON "ConceptoCobro"("cursoId");

-- CreateIndex
CREATE UNIQUE INDEX "ConceptoCobro_cursoId_nombre_key" ON "ConceptoCobro"("cursoId", "nombre");

-- CreateIndex
CREATE INDEX "ConceptoAsignado_matriculaId_idx" ON "ConceptoAsignado"("matriculaId");

-- CreateIndex
CREATE INDEX "ConceptoAsignado_conceptoCobroId_idx" ON "ConceptoAsignado"("conceptoCobroId");

-- CreateIndex
CREATE INDEX "ConceptoAsignado_estado_idx" ON "ConceptoAsignado"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "MetodoPago_nombre_key" ON "MetodoPago"("nombre");

-- CreateIndex
CREATE INDEX "Pago_fecha_idx" ON "Pago"("fecha");

-- CreateIndex
CREATE INDEX "Pago_registradoPorId_idx" ON "Pago"("registradoPorId");

-- CreateIndex
CREATE INDEX "DetallePago_pagoId_idx" ON "DetallePago"("pagoId");

-- CreateIndex
CREATE INDEX "DetallePago_metodoPagoId_idx" ON "DetallePago"("metodoPagoId");

-- CreateIndex
CREATE INDEX "PagoAplicado_conceptoAsignadoId_idx" ON "PagoAplicado"("conceptoAsignadoId");

-- CreateIndex
CREATE UNIQUE INDEX "PagoAplicado_pagoId_conceptoAsignadoId_key" ON "PagoAplicado"("pagoId", "conceptoAsignadoId");

-- CreateIndex
CREATE UNIQUE INDEX "CategoriaGasto_nombre_key" ON "CategoriaGasto"("nombre");

-- CreateIndex
CREATE INDEX "Gasto_cursoId_idx" ON "Gasto"("cursoId");

-- CreateIndex
CREATE INDEX "Gasto_categoriaId_idx" ON "Gasto"("categoriaId");

-- CreateIndex
CREATE INDEX "Gasto_fecha_idx" ON "Gasto"("fecha");

-- CreateIndex
CREATE INDEX "Respaldo_tipo_idx" ON "Respaldo"("tipo");

-- CreateIndex
CREATE INDEX "Respaldo_estado_idx" ON "Respaldo"("estado");

-- CreateIndex
CREATE INDEX "Respaldo_creadoEn_idx" ON "Respaldo"("creadoEn");
