import datos from "./notas-de-corte.json"
import { dobleCon, gradosConPagina, paginaDeGrado, type GradoConPagina } from "./notas-corte-grados"
import { nombreCentro, nombreGrado } from "./notas-corte-nombres"

// Notas de corte de las universidades públicas andaluzas (cupo general). Los datos salen de
// src/data/notas-de-corte.json, que genera `npm run notas:actualizar` a partir de los CSV
// oficiales. Un año sin dato es null y se muestra como «—»: nunca se rellena.

export const rutaNotas = "/notas-de-corte/"
export const fuenteNotas = datos.fuente
// Día en que se descargaron los datos: es la fecha que se ve en las páginas y el <lastmod>.
export const extraido = datos.extraido
export const anios = datos.anios
export const ultimo = anios.at(-1)!
// Acuerdo de admisión del curso 2026-2027, artículo 13: cómo se ordenan las solicitudes de
// ciclo formativo según esté relacionado o no con la rama del grado.
export const bojaAdmision = "https://www.juntadeandalucia.es/boja/2026/66/23"

export interface Nota {
  // Nota para Bachillerato y ciclo formativo preferente, en milésimas (12956 = 12,956).
  valor: number
  // Con «N.P.», la nota que se aplicó solo al ciclo formativo no preferente.
  noPreferente: number | null
}

export interface Titulacion {
  codigo: string
  original: string
  grado: string
  centro: string
  universidad: Universidad
  area: Area
  pagina: GradoConPagina | undefined
  // Una por curso, en el orden de `anios`.
  notas: (Nota | null)[]
}

export interface Universidad {
  clave: string
  slug: string
  nombre: string
  corto: string
}

export const universidades: Universidad[] = [
  { clave: "ALMERÍA", slug: "universidad-de-almeria", nombre: "Universidad de Almería", corto: "Almería" },
  { clave: "CÁDIZ", slug: "universidad-de-cadiz", nombre: "Universidad de Cádiz", corto: "Cádiz" },
  { clave: "CÓRDOBA", slug: "universidad-de-cordoba", nombre: "Universidad de Córdoba", corto: "Córdoba" },
  { clave: "GRANADA", slug: "universidad-de-granada", nombre: "Universidad de Granada", corto: "Granada" },
  { clave: "HUELVA", slug: "universidad-de-huelva", nombre: "Universidad de Huelva", corto: "Huelva" },
  { clave: "JAÉN", slug: "universidad-de-jaen", nombre: "Universidad de Jaén", corto: "Jaén" },
  { clave: "MÁLAGA", slug: "universidad-de-malaga", nombre: "Universidad de Málaga", corto: "Málaga" },
  { clave: "P. OLAVIDE", slug: "universidad-pablo-de-olavide", nombre: "Universidad Pablo de Olavide", corto: "Pablo de Olavide" },
  { clave: "SEVILLA", slug: "universidad-de-sevilla", nombre: "Universidad de Sevilla", corto: "Sevilla" },
]

export interface Area {
  clave: string
  slug: string
  nombre: string
}

export const areas: Area[] = [
  { clave: "AYH", slug: "artes-y-humanidades", nombre: "Artes y Humanidades" },
  { clave: "C", slug: "ciencias", nombre: "Ciencias" },
  { clave: "SD", slug: "ciencias-de-la-salud", nombre: "Ciencias de la Salud" },
  { clave: "SYJ", slug: "sociales-y-juridicas", nombre: "Ciencias Sociales y Jurídicas" },
  { clave: "IYA", slug: "ingenieria-y-arquitectura", nombre: "Ingeniería y Arquitectura" },
  // La fuente no asigna área («SIN») a algunos dobles grados que combinan dos.
  { clave: "SIN", slug: "sin-area", nombre: "Dobles grados sin área asignada" },
]

const exigir = <T>(valor: T | undefined, que: string): T => {
  if (valor === undefined) throw new Error(`Notas de corte: ${que}`)
  return valor
}
const milesimas = (n: number) => Math.round(n * 1000)

type Registro = { original: string; sufijo: string | null; bachillerato: number }

export const titulaciones: Titulacion[] = datos.titulaciones.map((t) => {
  const notas = t.notas as Record<string, Registro | undefined>
  return {
    codigo: t.codigo,
    original: t.grado,
    grado: nombreGrado(t.grado),
    centro: nombreCentro(t.centro),
    universidad: exigir(universidades.find((u) => u.clave === t.universidad), `universidad ${t.universidad}`),
    area: exigir(areas.find((a) => a.clave === t.area), `área «${t.area}» (${t.codigo})`),
    pagina: paginaDeGrado(t.grado),
    notas: anios.map((anio) => {
      const n = notas[anio]
      if (!n) return null
      const noPreferente = n.sufijo === "N.P." ? milesimas(Number(n.original.split(" ")[0].replace(",", "."))) : null
      return { valor: milesimas(n.bachillerato), noPreferente }
    }),
  }
})

// La tabla de equivalencias se revisa a mano: si un nombre deja de existir en la fuente, el build
// falla para que se actualice; si un grado llega a 5 universidades sin tener página, avisa.
for (const g of gradosConPagina)
  for (const v of g.variantes)
    exigir(titulaciones.find((t) => t.original === v), `la variante «${v}» ya no está en los datos (notas-corte-grados.ts)`)
const presencia = new Map<string, Set<string>>()
for (const t of titulaciones)
  if (!t.pagina && t.notas.at(-1)) presencia.set(t.original, (presencia.get(t.original) ?? new Set()).add(t.universidad.slug))
for (const [grado, donde] of presencia)
  if (donde.size >= 5) console.warn(`Notas de corte: «${grado}» se imparte en ${donde.size} universidades y no tiene página`)

export const rutaUniversidad = (u: Universidad) => `${rutaNotas}${u.slug}/`
export const rutaGrado = (g: GradoConPagina) => `${rutaNotas}${g.slug}/`
// Enlace al buscador con el estado de los filtros.
export const rutaBuscador = (filtros: Record<string, string>) => `${rutaNotas}?${new URLSearchParams(filtros)}`

// ---------- Formato ----------

// Siempre con coma y tres decimales: 12956 → "12,956".
export const formato = (valor: number) => (valor / 1000).toFixed(3).replace(".", ",")
export const conSigno = (diferencia: number) =>
  `${diferencia > 0 ? "+" : diferencia < 0 ? "−" : ""}${formato(Math.abs(diferencia))}`
export const cursoDe = (anio: number) => `${anio}/${anio + 1}`

// ---------- Cálculos ----------

const indice = (anio: number) => anios.indexOf(anio)
export const notaEn = (t: Titulacion, anio: number) => t.notas[indice(anio)] ?? null

// Diferencia con el curso anterior; null si falta alguno de los dos.
export function variacion(t: Titulacion, anio = ultimo) {
  const actual = notaEn(t, anio)
  const previa = notaEn(t, anio - 1)
  return actual && previa ? actual.valor - previa.valor : null
}

export const conNota = (lista: Titulacion[], anio = ultimo) => lista.filter((t) => notaEn(t, anio))

export const porNota = (lista: Titulacion[], anio = ultimo) =>
  [...conNota(lista, anio)].sort(
    (a, b) =>
      notaEn(b, anio)!.valor - notaEn(a, anio)!.valor ||
      a.grado.localeCompare(b.grado, "es") ||
      a.universidad.nombre.localeCompare(b.universidad.nombre, "es") ||
      a.centro.localeCompare(b.centro, "es"),
  )

// Lo que se cuenta en el resumen de cada página, calculado con sus propias titulaciones.
export function resumen(lista: Titulacion[]) {
  const actuales = porNota(lista)
  const alta = actuales[0]
  const minima = notaEn(actuales.at(-1)!, ultimo)!.valor
  const comparables = actuales
    .map((t) => ({ t, cambio: variacion(t) }))
    .filter((x): x is { t: Titulacion; cambio: number } => x.cambio !== null)
  const ordenados = [...comparables].sort((a, b) => b.cambio - a.cambio)
  const subida = ordenados.find((x) => x.cambio > 0)
  const bajada = ordenados.findLast((x) => x.cambio < 0)
  // Tendencia: el mismo recuento con las notas de cinco cursos antes.
  const antes = ultimo - 5
  const largo = actuales.flatMap((t) => {
    const previa = notaEn(t, antes)
    return previa ? [notaEn(t, ultimo)!.valor - previa.valor] : []
  })
  const contar = (cambios: number[]) => ({
    total: cambios.length,
    suben: cambios.filter((c) => c > 0).length,
    bajan: cambios.filter((c) => c < 0).length,
    iguales: cambios.filter((c) => c === 0).length,
  })
  // Récord: la nota más alta de todos los cursos.
  let record = { t: alta, anio: ultimo, valor: 0 }
  for (const t of lista)
    t.notas.forEach((n, i) => {
      if (n && n.valor > record.valor) record = { t, anio: anios[i], valor: n.valor }
    })
  return {
    actuales,
    alta,
    minima,
    enMinima: actuales.filter((t) => notaEn(t, ultimo)!.valor === minima),
    subida,
    bajada,
    curso: contar(comparables.map((x) => x.cambio)),
    antes,
    largo: contar(largo),
    record,
  }
}

export const deUniversidad = (u: Universidad) => titulaciones.filter((t) => t.universidad === u)
// Todas las titulaciones de la página de un grado, también las que ya no tienen nota este curso.
export const deGrado = (g: GradoConPagina) => titulaciones.filter((t) => t.pagina === g)
export const doblesDe = (g: GradoConPagina) => porNota(titulaciones.filter((t) => dobleCon(t.original, g)))
export const universidadesDe = (lista: Titulacion[]) => universidades.filter((u) => lista.some((t) => t.universidad === u))

export { gradosConPagina }
export type { GradoConPagina }

// Cómo se distingue una titulación dentro de la página de un grado: la universidad y, si allí hay
// varias, el nombre o el centro que las diferencia.
export function etiquetaEn(t: Titulacion, lista: Titulacion[]) {
  const hermanas = lista.filter((x) => x.universidad === t.universidad)
  const distintas = (campo: "grado" | "centro") => new Set(hermanas.map((x) => x[campo])).size > 1
  return [distintas("grado") && t.grado, distintas("centro") && t.centro].filter(Boolean).join(", ")
}

// Texto para title y description: la primera opción que cabe entre min y max caracteres.
export function elegir(opciones: string[], min: number, max: number) {
  const valida = opciones.find((o) => o.length >= min && o.length <= max)
  return exigir(valida, `ningún texto entre ${min} y ${max} caracteres: ${opciones.map((o) => `${o.length} ${o}`).join(" | ")}`)
}
