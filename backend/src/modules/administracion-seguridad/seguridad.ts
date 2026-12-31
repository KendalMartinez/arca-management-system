import { prisma } from "../../config/prisma.js";
import { ErrorApi } from "../../utils/error.js";
import { validarCuerpo } from "../../utils/validaciones.js";

export function politica() {
  return prisma.politicaSeguridad.findUniqueOrThrow({ where: { id: 1 } });
}

const limites = {
  intentosMaximos: [1, 20],
  bloqueoMinutos: [1, 1440],
  accesoMinutos: [1, 60],
  renovacionDias: [1, 30],
  recuperacionMinutos: [1, 60],
  longitudMinima: [12, 72],
} as const;

export async function actualizarPolitica(valor: unknown, usuarioId: number) {
  const datos = validarCuerpo(valor);
  if (!Object.keys(datos).length) throw new ErrorApi(400, "Indique algún cambio.");
  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "cierreGlobal" || campo === "registrarEventos") {
      if (typeof valor !== "boolean") throw new ErrorApi(400, campo + " debe ser booleano.");
    } else {
      if (!Object.hasOwn(limites, campo)) throw new ErrorApi(400, "Campo de seguridad desconocido.");
      const [min, max] = limites[campo as keyof typeof limites];
      if (typeof valor !== "number" || !Number.isInteger(valor) || valor < min || valor > max) {
        throw new ErrorApi(400, campo + " debe ser entero entre " + min + " y " + max + ".");
      }
    }
  }
  return prisma.$transaction(async tx => {
    const previa = await tx.politicaSeguridad.findUniqueOrThrow({ where: { id: 1 } });
    const nueva = await tx.politicaSeguridad.update({ where: { id: 1 }, data: datos });
    if (previa.registrarEventos || nueva.registrarEventos) {
      await tx.eventoSeguridad.create({ data: { usuarioId, evento: "CAMBIO_POLITICA" } });
    }
    return nueva;
  });
}

export async function registrar(evento: string, usuarioId?: number) {
  if ((await politica()).registrarEventos) {
    await prisma.eventoSeguridad.create({ data: { evento, usuarioId } });
  }
}

export function eventos() {
  return prisma.eventoSeguridad.findMany({ orderBy: { id: "desc" }, take: 100 });
}
