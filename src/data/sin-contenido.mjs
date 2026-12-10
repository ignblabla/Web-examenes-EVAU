// Páginas de listado que existen aunque todavía no tengan ningún examen publicado (cola de
// publicación diaria): /<asignatura>/<año>/, /examenes-<año>/ y /examenes-anteriores/. Mientras
// no enlacen ningún examen publicado llevan noindex y no entran en el sitemap, para que Google
// no las vea como páginas vacías. En cuanto se publica su primer examen, el siguiente build las
// vuelve indexables y las añade al sitemap.
// Lo usan astro.config.mjs (filtro del sitemap) y las páginas (prop noindex de Base). Es .mjs y
// lee la cola con fs para que astro.config.mjs lo pueda importar sin pasar por Vite.
import fs from "node:fs"

const cola = JSON.parse(fs.readFileSync(new URL("../../cola-publicacion.json", import.meta.url), "utf8"))
const publicados = cola.examenes.filter((e) => e.estado === "publicado")

// ¿Hay algún examen publicado de esa asignatura (opcional) y ese año?
export const hayPublicados = (anio, asignatura) =>
  publicados.some((e) => e.anio === anio && (!asignatura || e.asignatura === asignatura))

// Último curso con exámenes en la cola: /examenes-anteriores/ lista los anteriores a él.
const ultimoAnio = Math.max(...cola.examenes.map((e) => e.anio))
export const anterioresConPublicados = publicados.some((e) => e.anio < ultimoAnio)

// ¿Es la ruta una página de listado sin ningún examen publicado?
export function listadoVacio(ruta) {
  let m = ruta.match(/^\/examenes-(\d{4})\/$/)
  if (m) return !hayPublicados(Number(m[1]))
  m = ruta.match(/^\/([a-z-]+)\/(\d{4})\/$/)
  if (m) return !hayPublicados(Number(m[2]), m[1])
  if (ruta === "/examenes-anteriores/") return !anterioresConPublicados
  return false
}
