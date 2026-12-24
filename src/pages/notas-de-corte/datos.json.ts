import type { APIRoute } from "astro"
import { alias } from "../../data/notas-corte-grados"
import { anios, areas, titulaciones, universidades } from "../../data/notas-corte"

// Datos del buscador de /notas-de-corte/, compactos: el navegador los pide al usarlo por primera
// vez. Cada fila es [grado, universidad, centro, área, notas], con índices a las listas. Las notas
// van en milésimas y en el orden de «anios»: 0 es «sin dato» y un número negativo, un 5,000 para
// Bachillerato con esa nota (sin el signo) para el ciclo formativo no preferente.
export const GET: APIRoute = () => {
  const originales = [...new Set(titulaciones.map((t) => t.original))]
  const centros = [...new Set(titulaciones.map((t) => t.centro))]
  const cuerpo = {
    anios,
    universidades: universidades.map((u) => [u.nombre, u.slug]),
    areas: areas.map((a) => a.slug),
    centros,
    // [nombre, slug de su página o "", nombre de la página o "", otras formas de buscarlo]
    grados: originales.map((o) => {
      const t = titulaciones.find((x) => x.original === o)!
      return [t.grado, t.pagina?.slug ?? "", t.pagina?.nombre ?? "", alias.filter(([re]) => re.test(o)).map(([, a]) => a).join(" ")]
    }),
    filas: titulaciones.map((t) => [
      originales.indexOf(t.original),
      universidades.indexOf(t.universidad),
      centros.indexOf(t.centro),
      areas.indexOf(t.area),
      t.notas.map((n) => (!n ? 0 : n.noPreferente !== null ? -n.noPreferente : n.valor)),
    ]),
  }
  return new Response(JSON.stringify(cuerpo), { headers: { "Content-Type": "application/json; charset=utf-8" } })
}
