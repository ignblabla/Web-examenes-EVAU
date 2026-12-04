// Qué exámenes están publicados: los que tienen estado "publicado" en cola-publicacion.json
// (la actualiza cada día scripts/publicacion.mjs). El resto son borradores: su ruta solo genera
// una redirección temporal a la asignatura y no salen en ningún listado, enlace ni sitemap.
// Todas las páginas leen los exámenes y sus partes por temas con examenesPublicados() y
// ejerciciosPublicados(), nunca con getCollection directamente.
import { getCollection } from "astro:content"
import cola from "../../cola-publicacion.json"
import { cursos, examenesDe, type Examen } from "./examenes"

export interface EntradaCola {
  asignatura: string
  anio: number
  convocatoria: string
  archivo: string
  estado: "pendiente" | "publicado" | "no disponible"
  fechaPrevista: string
  fechaPublicacion: string
}

export const entradas = cola.examenes as EntradaCola[]
export const horaPublicacion = cola.hora
// Cuántos exámenes se publican cada día ("porDia" en la cola).
export const porDia: number = (cola as { porDia?: number }).porDia ?? 1
const numeros = ["", "un", "dos", "tres", "cuatro", "cinco"]
// "dos exámenes resueltos nuevos" o "un examen resuelto nuevo", según porDia.
export const nuevosCadaDia =
  porDia === 1 ? "un examen resuelto nuevo" : `${numeros[porDia] ?? porDia} exámenes resueltos nuevos`

const clave = (asignatura: string, anio: number, convocatoria: string) => `${asignatura}/${anio}/${convocatoria}`

// id del examen (matematicas-ii/2026/junio) → fecha y hora de publicación (ISO con desfase).
const publicados = new Map(
  entradas
    .filter((e) => e.estado === "publicado")
    .map((e) => [clave(e.asignatura, e.anio, e.convocatoria), e.fechaPublicacion]),
)

export const estaPublicado = (id: string) => publicados.has(id)
export const fechaPublicacion = (id: string) => publicados.get(id)

export async function examenesPublicados() {
  return getCollection("examenes", (e) => estaPublicado(e.id))
}

export async function ejerciciosPublicados() {
  return getCollection("ejercicios", (e) =>
    estaPublicado(clave(e.data.asignatura, e.data.anio, e.data.convocatoria)),
  )
}

// Fecha prevista del siguiente examen pendiente, en general o de una asignatura y año.
export function proximaFecha(filtro: { asignatura?: string; anio?: number } = {}) {
  return entradas.find(
    (e) =>
      e.estado === "pendiente" &&
      (!filtro.asignatura || e.asignatura === filtro.asignatura) &&
      (!filtro.anio || e.anio === filtro.anio),
  )?.fechaPrevista
}

// Los últimos exámenes publicados, del más reciente al más antiguo.
export function ultimosPublicados(filtro: { asignatura?: string; anio?: number } = {}, n = 5) {
  return entradas
    .filter(
      (e) =>
        e.estado === "publicado" &&
        (!filtro.asignatura || e.asignatura === filtro.asignatura) &&
        (!filtro.anio || e.anio === filtro.anio),
    )
    .sort((a, b) => b.fechaPublicacion.localeCompare(a.fechaPublicacion))
    .slice(0, n)
    .map((e) => {
      const curso = cursos.find((c) => c.anio === e.anio)
      const examen = curso && examenesDe(curso).find((x) => x.slug === e.convocatoria)
      return { ...e, examen: examen as Examen }
    })
    .filter((e) => e.examen)
}

// Rutas de los borradores (para el sitemap y las redirecciones): exámenes con archivo pero sin
// publicar.
export const rutasBorrador = entradas
  .filter((e) => e.estado === "pendiente")
  .map((e) => `/${e.asignatura}/${e.anio}/${e.convocatoria}/`)
