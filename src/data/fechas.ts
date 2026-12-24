import { execFileSync } from "node:child_process"
import fs from "node:fs"
import { calculadoras, rutaCalculadoras } from "./calculadoras"
import { calendario, rutaFechas } from "./calendario"
import { fechasNombres, rutaNombres } from "./examenes"
import { orientaciones, rutaOrientaciones } from "./orientaciones"
import cola from "../../cola-publicacion.json"
import notasDeCorte from "./notas-de-corte.json"

// Fechas de publicación y de última modificación de cada página: la publicación de cada examen
// sale de cola-publicacion.json y las modificaciones, del historial de git de sus archivos. La página (article:modified_time, "Revisado el…") y el
// sitemap (<lastmod>) las piden con fechasDe(ruta), así que siempre coinciden.

// Primer y último commit de cada archivo de contenido, con un solo git log para todo el build
// en lugar de uno por página.
let historial: Map<string, { primera: string; ultima: string }> | undefined
function historialDe(archivo: string) {
  if (!historial) {
    historial = new Map()
    // Una sola comprobación por build (aquí solo se entra la primera vez): con un clon
    // superficial, git log atribuye todos los archivos al último commit y todas las páginas
    // saldrían con la fecha del despliegue. Mejor que el build falle.
    let superficial = false
    try {
      superficial =
        execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim() === "true"
    } catch {
      // Sin git: se trata abajo.
    }
    if (superficial) {
      throw new Error("Historial de git incompleto (clon superficial): usa fetch-depth: 0 en el checkout")
    }
    try {
      const salida = execFileSync("git", ["log", "--format=%cs", "--name-only", "--", "src/content"], {
        encoding: "utf8",
      })
      // El log va del commit más reciente al más antiguo.
      let fecha = ""
      for (const linea of salida.split("\n")) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(linea)) fecha = linea
        else if (linea) {
          const previo = historial.get(linea)
          historial.set(linea, { primera: fecha, ultima: previo?.ultima ?? fecha })
        }
      }
    } catch {
      // Sin git disponible no hay historial y se usa la fecha de hoy.
    }
  }
  return historial.get(archivo)
}

const mdx = (carpeta: string) =>
  fs.existsSync(carpeta)
    ? fs
        .readdirSync(carpeta, { recursive: true, encoding: "utf8" })
        .filter((f) => f.endsWith(".mdx"))
        .map((f) => `${carpeta}/${f.replace(/\\/g, "/")}`)
    : []

// Archivos de contenido de un examen: el examen y sus partes resueltas en cada tema, incluidos
// los tramos de un tema partido (junio-2.mdx).
function archivosExamen(asignatura: string, anio: string, convocatoria: string) {
  const parte = new RegExp(`/${anio}/${convocatoria}(-\\d+)?\\.mdx$`)
  return [
    `src/content/examenes/${asignatura}/${anio}/${convocatoria}.mdx`,
    ...mdx(`src/content/ejercicios/${asignatura}`).filter((f) => parte.test(f)),
  ]
}

// Fecha y hora de publicación de cada examen publicado (cola-publicacion.json).
const publicacion = new Map(
  cola.examenes
    .filter((e) => e.estado === "publicado")
    .map((e) => [`${e.asignatura}/${e.anio}/${e.convocatoria}`, e.fechaPublicacion]),
)

// Un examen publicado: datePublished es el día en que se publicó (ISO con la hora de Madrid) y
// dateModified, esa misma fecha o la del último commit de sus archivos si es posterior.
function fechasExamen(asignatura: string, anio: string, convocatoria: string) {
  const publicado = publicacion.get(`${asignatura}/${anio}/${convocatoria}`)
  if (!publicado) return undefined
  const ultima = archivosExamen(asignatura, anio, convocatoria)
    .map(historialDe)
    .filter((h) => h !== undefined)
    .map((h) => h.ultima)
    .sort()
    .at(-1)
  return { publicado, modificado: ultima && ultima > publicado.slice(0, 10) ? ultima : publicado }
}

// Fechas de una página a partir de su ruta, o undefined si la página no las tiene:
// - Examen (/fisica/2026/junio/): las de fechasExamen(); undefined si es un borrador.
// - Año de una asignatura (/fisica/2026/) y curso (/examenes-2026/): la publicación más antigua
//   y la modificación más reciente de sus exámenes publicados; undefined si aún no hay ninguno.
export function fechasDe(ruta: string) {
  const [asignatura, segunda, tercera, cuarta] = ruta.split("/").filter(Boolean)
  const curso = asignatura?.match(/^examenes-(\d{4})$/)?.[1]
  let examenes: { publicado: string; modificado: string }[] = []
  if (curso && !segunda) {
    examenes = [...publicacion.keys()]
      .map((id) => id.split("/"))
      .filter(([, anio]) => anio === curso)
      .map(([a, anio, c]) => fechasExamen(a, anio, c)!)
  } else if (/^\d{4}$/.test(segunda ?? "") && !tercera) {
    examenes = [...publicacion.keys()]
      .map((id) => id.split("/"))
      .filter(([a, anio]) => a === asignatura && anio === segunda)
      .map(([a, anio, c]) => fechasExamen(a, anio, c)!)
  } else if (/^\d{4}$/.test(segunda ?? "") && tercera && !cuarta) {
    return fechasExamen(asignatura, segunda, tercera)
  } else {
    return undefined
  }
  if (examenes.length === 0) return undefined
  const dia = (f: string) => f.slice(0, 10)
  return {
    publicado: examenes.map((e) => e.publicado).sort((x, y) => dia(x).localeCompare(dia(y)))[0],
    modificado: examenes.map((e) => e.modificado).sort((x, y) => dia(x).localeCompare(dia(y))).at(-1)!,
  }
}

// Páginas que no salen de la colección y cuya revisión se anota a mano en su archivo de datos:
// las orientaciones, el calendario, las calculadoras y la página de PAU, PEvAU, EBAU.
const fechasFijas = new Map<string, string>([
  ...orientaciones.map((o): [string, string] => [rutaOrientaciones(o.asignatura), o.revisado]),
  [rutaFechas, calendario.actualizado],
  [rutaCalculadoras, calculadoras.actualizado],
  [rutaNombres, fechasNombres.revisado],
])

// <lastmod> del sitemap: la misma fecha que se ve en la página ("Revisado el…", "Actualizado
// el…"). La llevan los exámenes, las páginas de año y las de fecha fija.
export function fechaSitemap(ruta: string) {
  // Notas de corte: el día en que se descargaron los datos, igual en todas sus páginas.
  if (ruta.startsWith("/notas-de-corte/")) return notasDeCorte.extraido
  return fechasFijas.get(ruta) ?? fechasDe(ruta)?.modificado
}

export function fechaLarga(fecha: string) {
  return new Date(`${fecha.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}
