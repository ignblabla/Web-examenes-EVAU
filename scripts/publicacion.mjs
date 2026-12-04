#!/usr/bin/env node
// Publicación diaria de exámenes: un examen nuevo cada día a las 10:00 (Europe/Madrid).
//
// La cola (cola-publicacion.json) dice qué exámenes están publicados; el resto son borradores:
// el build no genera su página (solo una redirección temporal a la asignatura), no salen en el
// sitemap ni en ningún listado (src/data/publicacion.ts). Este script solo lee y actualiza la
// cola y el registro (publicacion.log): compilar y desplegar lo hace el workflow
// .github/workflows/publicacion-diaria.yml. No necesita dependencias.
//
// Uso (npm run cola -- <orden>):
//   generar [--inicio=AAAA-MM-DD]  Crea la cola en el orden fijado. No pisa una cola existente.
//   lista                          Toda la cola con su estado y su fecha.
//   hoy                            Qué examen toca hoy (o cuál se ha publicado hoy).
//   proximos [n]                   Los n siguientes (10 por defecto).
//   publicar                       Publica el siguiente si toca (a partir de las 10:00 de Madrid y
//                                  si hoy no se ha publicado ninguno). Es lo que lanza el cron.
//   publicar --forzar              Publica el siguiente ya, aunque hoy ya se haya publicado otro.
//   simular [--dias=3] [--fecha=AAAA-MM-DDTHH:MM]
//                                  Qué se publicaría (y dónde aparecería) sin tocar nada.
//   pausar / reanudar              Detiene o reanuda la publicación diaria.
//   fallo "texto"                  Anota un fallo en el registro (lo usa el workflow).
//
// --fecha=AAAA-MM-DDTHH:MM (hora de Madrid) sirve en cualquier orden para probar otro día.
import fs from "node:fs"

const COLA = "cola-publicacion.json"
const LOG = "publicacion.log"
const ZONA = "Europe/Madrid"
const HORA = 10

// Orden de publicación: por año (del más reciente al más antiguo), dentro de cada año por
// convocatoria y dentro de cada convocatoria por asignatura.
const ANIOS = [2026, 2025, 2024, 2023, 2022, 2021]
const CONVOCATORIAS = ["junio", "julio", "reserva-1", "reserva-2", "reserva-3", "reserva-4"]
const ASIGNATURAS = ["matematicas-ii", "matematicas-aplicadas", "fisica", "ingles", "frances"]
const NOMBRES = {
  "matematicas-ii": "Matemáticas II",
  "matematicas-aplicadas": "Matemáticas CCSS",
  fisica: "Física",
  ingles: "Inglés",
  frances: "Francés",
}

const args = process.argv.slice(2)
const orden = args.find((a) => !a.startsWith("--")) ?? "hoy"
const opcion = (nombre) => args.find((a) => a.startsWith(`--${nombre}`))?.split("=")[1] ?? (args.includes(`--${nombre}`) ? true : undefined)

// ---------- Fechas en la hora de Madrid ----------

// Fecha, hora y ISO con el desfase de Madrid (+01:00 en invierno, +02:00 en verano).
function madrid(instante = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONA,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "longOffset",
    })
      .formatToParts(instante)
      .map((p) => [p.type, p.value]),
  )
  const desfase = partes.timeZoneName === "GMT" ? "+00:00" : partes.timeZoneName.replace("GMT", "")
  const fecha = `${partes.year}-${partes.month}-${partes.day}`
  return {
    fecha,
    hora: Number(partes.hour),
    iso: `${fecha}T${partes.hour}:${partes.minute}:${partes.second}${desfase}`,
  }
}

// "2026-12-07T10:00" en hora de Madrid → instante real.
function instanteDe(local) {
  const [fecha, hora = `${String(HORA).padStart(2, "0")}:00`] = local.split("T")
  // El desfase de ese día: se prueba con +01:00 y se corrige si en esa fecha era +02:00.
  let instante = new Date(`${fecha}T${hora}:00+01:00`)
  if (madrid(instante).hora !== Number(hora.slice(0, 2))) instante = new Date(`${fecha}T${hora}:00+02:00`)
  return instante
}

const ahora = () => madrid(opcion("fecha") ? instanteDe(opcion("fecha")) : new Date())

function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
function fechaCorta(fecha) {
  const d = new Date(`${fecha}T12:00:00Z`)
  return `${DIAS[d.getUTCDay()].padEnd(9)} ${String(d.getUTCDate()).padStart(2)} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

// ---------- Cola ----------

const leer = () => JSON.parse(fs.readFileSync(COLA, "utf8"))
const guardar = (cola) => fs.writeFileSync(COLA, JSON.stringify(cola, null, 2) + "\n")
const id = (e) => `${e.asignatura}/${e.anio}/${e.convocatoria}`
const ruta = (e) => `/${id(e)}/`
const nombre = (e) => `${NOMBRES[e.asignatura]}, ${e.convocatoria.replace("-", " ")} de ${e.anio}`

function registrar(texto) {
  const linea = `${ahora().iso} ${texto}`
  fs.appendFileSync(LOG, linea + "\n")
  console.log(linea)
}

// Primer día libre: hoy si aún no se ha publicado nada hoy (y la cola ya ha empezado), si no
// mañana. Así un día que falla no se recupera publicando dos a la vez.
function primerHueco(cola, momento) {
  const publicadoHoy = cola.examenes.some((e) => e.fechaPublicacion.startsWith(momento.fecha))
  const base = publicadoHoy ? sumarDias(momento.fecha, 1) : momento.fecha
  return base < cola.inicio ? cola.inicio : base
}

// Fechas previstas de los pendientes, un día cada uno a partir del primer hueco. Los "no
// disponible" no gastan día.
function recalcular(cola, momento) {
  let fecha = primerHueco(cola, momento)
  for (const e of cola.examenes) {
    if (e.estado === "pendiente") {
      e.fechaPrevista = fecha
      fecha = sumarDias(fecha, 1)
    } else if (e.estado === "no disponible") {
      e.fechaPrevista = ""
    }
  }
}

// Marca como "no disponible" lo que no tenga archivo (o "pendiente" si el archivo aparece).
function comprobarArchivos(cola) {
  for (const e of cola.examenes) {
    if (e.estado === "publicado") continue
    e.estado = fs.existsSync(e.archivo) ? "pendiente" : "no disponible"
  }
}

// Dónde aparece un examen al publicarse.
function listados(e) {
  const lista = [
    "portada (Últimos exámenes publicados)",
    `/${e.asignatura}/ (Últimos exámenes publicados y archivo por años)`,
    `/${e.asignatura}/${e.anio}/ (convocatorias y Últimos exámenes publicados)`,
    `/examenes-${e.anio}/ (tabla de convocatorias y Últimos exámenes publicados)`,
  ]
  if (e.convocatoria === "julio") lista.push("/extraordinaria/")
  lista.push("sitemap-0.xml", "llms.txt")
  return lista
}

// ---------- Órdenes ----------

function generar() {
  if (fs.existsSync(COLA) && !opcion("forzar")) {
    console.error(`${COLA} ya existe: no se regenera para no perder el estado. Usa --forzar si de verdad quieres empezar de cero.`)
    process.exit(1)
  }
  const cola = {
    descripcion:
      "Cola de publicación diaria: un examen cada día a las 10:00 (Europe/Madrid). La genera y la actualiza scripts/publicacion.mjs; el build solo publica las entradas con estado \"publicado\".",
    zona: ZONA,
    hora: `${String(HORA).padStart(2, "0")}:00`,
    inicio: opcion("inicio") ?? "2026-12-04",
    pausada: false,
    examenes: ANIOS.flatMap((anio) =>
      CONVOCATORIAS.flatMap((convocatoria) =>
        ASIGNATURAS.map((asignatura) => ({
          asignatura,
          anio,
          convocatoria,
          archivo: `src/content/examenes/${asignatura}/${anio}/${convocatoria}.mdx`,
          estado: "pendiente",
          fechaPrevista: "",
          fechaPublicacion: "",
        })),
      ),
    ),
  }
  comprobarArchivos(cola)
  recalcular(cola, madrid(instanteDe(`${cola.inicio}T00:00`)))
  guardar(cola)
  const n = (estado) => cola.examenes.filter((e) => e.estado === estado).length
  console.log(`${COLA}: ${cola.examenes.length} entradas, ${n("pendiente")} pendientes, ${n("no disponible")} no disponibles.`)
}

function lista() {
  const cola = leer()
  cola.examenes.forEach((e, i) => {
    const fecha = e.estado === "publicado" ? e.fechaPublicacion.slice(0, 10) : e.fechaPrevista
    console.log(
      `${String(i + 1).padStart(3)}  ${e.estado.padEnd(13)}  ${fecha ? fechaCorta(fecha) : "—".padEnd(20)}  ${ruta(e)}`,
    )
  })
}

function hoy() {
  const cola = leer()
  const momento = ahora()
  const deHoy = cola.examenes.find((e) => e.fechaPublicacion.startsWith(momento.fecha))
  if (deHoy) return console.log(`Hoy (${momento.fecha}) ya se ha publicado ${ruta(deHoy)} a las ${deHoy.fechaPublicacion.slice(11, 16)}.`)
  recalcular(cola, momento)
  const siguiente = cola.examenes.find((e) => e.estado === "pendiente")
  if (!siguiente) return console.log("La cola está terminada: no queda nada por publicar.")
  const cuando = siguiente.fechaPrevista === momento.fecha ? `hoy a las ${cola.hora}` : `el ${siguiente.fechaPrevista} a las ${cola.hora}`
  console.log(`${cola.pausada ? "[PAUSADA] " : ""}Siguiente: ${ruta(siguiente)} (${nombre(siguiente)}), ${cuando}.`)
}

function proximos() {
  const cola = leer()
  recalcular(cola, ahora())
  const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 10)
  if (cola.pausada) console.log("[La publicación está pausada: las fechas valen a partir de reanudar.]")
  for (const e of cola.examenes.filter((e) => e.estado === "pendiente").slice(0, n))
    console.log(`${fechaCorta(e.fechaPrevista)}  ${ruta(e)}`)
}

function publicar() {
  const cola = leer()
  const momento = ahora()
  const forzar = opcion("forzar") === true
  const salida = (publicado, examen = "") => {
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `publicado=${publicado}\nexamen=${examen}\n`)
  }
  if (cola.pausada && !forzar) {
    console.log("Publicación pausada (\"pausada\": true en la cola): no se publica nada.")
    return salida(false)
  }
  if (momento.fecha < cola.inicio && !forzar) {
    console.log(`La publicación empieza el ${cola.inicio}: hoy (${momento.fecha}) no se publica nada.`)
    return salida(false)
  }
  const deHoy = cola.examenes.find((e) => e.fechaPublicacion.startsWith(momento.fecha))
  if (deHoy && !forzar) {
    console.log(`Hoy ya se ha publicado ${ruta(deHoy)}: no se publica otro.`)
    return salida(false)
  }
  if (momento.hora < HORA && !forzar) {
    console.log(`Son las ${momento.iso.slice(11, 16)} en Madrid: se publica a partir de las ${cola.hora}.`)
    return salida(false)
  }
  comprobarArchivos(cola)
  const siguiente = cola.examenes.find((e) => e.estado === "pendiente")
  if (!siguiente) {
    const ultima = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").trim().split("\n").at(-1) : ""
    if (!ultima?.includes("COLA TERMINADA")) registrar("COLA TERMINADA: no queda ningún examen pendiente.")
    else console.log("La cola está terminada.")
    guardar(cola)
    return salida(false)
  }
  siguiente.estado = "publicado"
  siguiente.fechaPublicacion = momento.iso
  siguiente.fechaPrevista ||= momento.fecha
  recalcular(cola, momento)
  guardar(cola)
  registrar(`PUBLICADO ${id(siguiente)}${forzar ? " (a mano, --forzar)" : ""}`)
  salida(true, id(siguiente))
}

function simular() {
  const cola = leer()
  const dias = Number(opcion("dias") ?? 1)
  let momento = ahora()
  comprobarArchivos(cola)
  for (let i = 0; i < dias; i++) {
    const publicadoHoy = cola.examenes.some((e) => e.fechaPublicacion.startsWith(momento.fecha))
    const siguiente = cola.examenes.find((e) => e.estado === "pendiente")
    console.log(`\n${fechaCorta(momento.fecha)}, ${momento.iso.slice(11, 16)} (Madrid)`)
    if (cola.pausada) console.log("  Pausada: no se publicaría nada.")
    else if (momento.fecha < cola.inicio) console.log(`  Antes del inicio (${cola.inicio}): nada.`)
    else if (publicadoHoy) console.log("  Ya hay un examen publicado hoy: nada.")
    else if (momento.hora < HORA) console.log(`  Antes de las ${cola.hora}: nada.`)
    else if (!siguiente) console.log("  Cola terminada: nada (se anotaría el aviso en el registro).")
    else {
      siguiente.estado = "publicado"
      siguiente.fechaPublicacion = momento.iso
      const fecha = new Date(`${momento.fecha}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      console.log(`  Publicaría: ${ruta(siguiente)} (${nombre(siguiente)})`)
      console.log(`  Archivo: ${siguiente.archivo}`)
      console.log(`  En la página: "Publicado el ${fecha}"`)
      console.log(`  JSON-LD datePublished: ${momento.iso} · sitemap <lastmod>: ${momento.iso}`)
      console.log(`  Aparecería en: ${listados(siguiente).join("; ")}`)
    }
    momento = madrid(instanteDe(`${sumarDias(momento.fecha, 1)}T${momento.iso.slice(11, 16)}`))
  }
  console.log("\n(Simulación: no se ha modificado la cola ni el registro.)")
}

function pausar(valor) {
  const cola = leer()
  cola.pausada = valor
  guardar(cola)
  registrar(valor ? "PAUSADA la publicación diaria" : "REANUDADA la publicación diaria")
}

const ordenes = {
  generar,
  lista,
  hoy,
  proximos,
  publicar,
  simular,
  pausar: () => pausar(true),
  reanudar: () => pausar(false),
  fallo: () => registrar(`ERROR ${args.slice(1).filter((a) => !a.startsWith("--")).join(" ") || "sin detalle"}`),
}

if (!ordenes[orden]) {
  console.error(`Orden desconocida: ${orden}. Órdenes: ${Object.keys(ordenes).join(", ")}`)
  process.exit(1)
}
ordenes[orden]()
