// Notas de corte de los grados de las universidades públicas andaluzas.
// Fuente única: buscador de años anteriores del Distrito Único Andaluz (Junta de Andalucía).
//
//   npm run notas:actualizar                descarga los CSV, los comprueba y genera el JSON
//   npm run notas:actualizar -- --sin-red   regenera el JSON a partir de los CSV guardados
//
// Los CSV se guardan tal como llegan en datos/notas-de-corte/<año>.csv y el JSON normalizado en
// src/data/notas-de-corte.json. La compilación solo usa esos archivos, nunca la red. Lo que debe
// cumplirse está en datos/notas-de-corte/controles.json: si algo no cuadra, el script enseña la
// diferencia, sale con error y no escribe nada. Nunca se rellena ni se estima una nota.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const raiz = fileURLToPath(new URL("..", import.meta.url))
const carpeta = path.join(raiz, "datos/notas-de-corte")
const salida = path.join(raiz, "src/data/notas-de-corte.json")
const base = "https://www.juntadeandalucia.es/economiaconocimientoempresasyuniversidad/sguit/"
const formulario = `${base}?q=grados&d=g_not_cor_anteriores_top.php`
const descarga = `${base}g_not_cor_anteriores_csv.php`

const controles = JSON.parse(fs.readFileSync(path.join(carpeta, "controles.json"), "utf8"))
const anios = Object.keys(controles.registrosPorAnio).map(Number).sort((a, b) => a - b)
const sinRed = process.argv.includes("--sin-red")

const CABECERA = "CURSO;UNIVERSIDAD;PETICION;GRADO;CENTRO;ÁREA;GENERAL;TITULADOS;MAYORES 25;MAYORES 40;MAYORES 45"
// Siglas de ÁREA: artes y humanidades, ciencias, salud, ingeniería y arquitectura, sociales y
// jurídicas, y SIN (sin área asignada).
const AREAS = ["AYH", "C", "SD", "IYA", "SYJ", "SIN"]

const espera = (ms) => new Promise((r) => setTimeout(r, ms))

// Una petición por año, en serie. Si falla, se visita el formulario y se repite con su cookie.
let cookie = ""
async function pedir(anio) {
  const respuesta = await fetch(descarga, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(cookie && { Cookie: cookie }) },
    body: `univpet=&titulpet=&familia=&anio=${anio}`,
    signal: AbortSignal.timeout(60_000),
  })
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
  const bytes = Buffer.from(await respuesta.arrayBuffer())
  if (!texto(bytes).startsWith("CURSO;")) throw new Error("la respuesta no es el CSV esperado")
  return bytes
}
async function descargar(anio) {
  try {
    return await pedir(anio)
  } catch (error) {
    console.warn(`${anio}: ${error.message}. Repito con la cookie del formulario.`)
    await espera(2000)
    const visita = await fetch(formulario, { signal: AbortSignal.timeout(60_000) })
    cookie = visita.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ")
    await espera(2000)
    return pedir(anio)
  }
}

// El contenido está en windows-1252 aunque la cabecera HTTP diga UTF-8, y empieza por tabuladores
// y un BOM de UTF-8, que leído como windows-1252 son tres caracteres sueltos.
function texto(bytes) {
  return new TextDecoder("windows-1252").decode(bytes).replace(/^\s*(?:ï»¿)?\s*/, "")
}

// CSV con «;», comillas opcionales (dobladas dentro del campo) y espacios sobrantes.
function filas(contenido) {
  const resultado = []
  let fila = []
  let campo = ""
  let entreComillas = false
  const cerrarCampo = () => {
    fila.push(campo.replace(/\s+/g, " ").trim())
    campo = ""
  }
  const cerrarFila = () => {
    cerrarCampo()
    if (fila.some((c) => c !== "")) resultado.push(fila)
    fila = []
  }
  for (let i = 0; i < contenido.length; i++) {
    const c = contenido[i]
    if (entreComillas) {
      if (c !== '"') campo += c
      else if (contenido[i + 1] === '"') campo += contenido[++i]
      else entreComillas = false
    } else if (c === '"') entreComillas = true
    else if (c === ";") cerrarCampo()
    else if (c === "\n") cerrarFila()
    else campo += c
  }
  if (campo || fila.length) cerrarFila()
  return resultado
}

const problemas = []
const numero = (t) => Number(t.replace(",", "."))

// GENERAL: «12,956 PREF», «7,120 N.P.» o «5,000». Con N.P., la nota de Bachillerato y ciclo
// preferente es 5,000 y la cifra publicada solo se aplica al ciclo formativo no preferente.
function general(original, donde) {
  const m = original.match(/^(\d{1,2},\d{3})(?: (PREF|N\.P\.))?$/)
  if (!m) {
    problemas.push(`${donde}: valor de GENERAL no reconocido: «${original}»`)
    return undefined
  }
  const valor = numero(m[1])
  if (!(valor >= 5 && valor <= 14)) problemas.push(`${donde}: nota general fuera de 5-14: ${original}`)
  return { original, sufijo: m[2] ?? null, bachillerato: m[2] === "N.P." ? 5 : valor }
}

const crudos = new Map()
for (const anio of anios) {
  const archivo = path.join(carpeta, `${anio}.csv`)
  if (sinRed) crudos.set(anio, fs.readFileSync(archivo))
  else {
    crudos.set(anio, await descargar(anio))
    console.log(`${anio}: ${crudos.get(anio).length} bytes`)
    if (anio !== anios.at(-1)) await espera(1500)
  }
}

const registros = []
for (const [anio, bytes] of crudos) {
  const [cabecera, ...datos] = filas(texto(bytes))
  if (cabecera?.join(";") !== CABECERA) problemas.push(`${anio}: cabecera distinta: ${cabecera?.join(";")}`)
  const vistos = new Set()
  for (const d of datos) {
    const [curso, universidad, codigo, grado, centro, area, nota] = d
    const donde = `${anio}, código ${codigo}`
    if (d.length !== 11) problemas.push(`${donde}: ${d.length} columnas en lugar de 11`)
    if (Number(curso) !== anio) problemas.push(`${donde}: CURSO ${curso}`)
    if (!/^\d+$/.test(codigo)) problemas.push(`${donde}: código no numérico`)
    if (vistos.has(codigo)) problemas.push(`${donde}: código repetido en el mismo año`)
    vistos.add(codigo)
    if (!universidad || !grado || !centro) problemas.push(`${donde}: falta universidad, grado o centro`)
    if (area && !AREAS.includes(area)) problemas.push(`${donde}: área desconocida: ${area}`)
    registros.push({ anio, universidad, codigo, grado, centro, area, general: general(nota ?? "", donde) })
  }
  const esperados = controles.registrosPorAnio[anio]
  if (datos.length !== esperados)
    problemas.push(`${anio}: ${datos.length} registros; se esperaban ${esperados} (diferencia ${datos.length - esperados})`)
}

const comparar = (nombre, real, esperado) => {
  if (real !== esperado) problemas.push(`${nombre}: ${real}; se esperaba ${esperado}`)
}
const total = Object.values(controles.registrosPorAnio).reduce((a, b) => a + b, 0)
comparar("Total de registros", registros.length, total)
comparar("Códigos distintos", new Set(registros.map((r) => r.codigo)).size, controles.codigosDistintos)
comparar("Universidades", new Set(registros.map((r) => r.universidad)).size, controles.universidades)
const buscar = (codigo, anio) => registros.find((r) => r.codigo === codigo && r.anio === anio)
for (const [codigo, notas] of Object.entries(controles.notas))
  for (const [anio, nota] of Object.entries(notas))
    comparar(`Código ${codigo} en ${anio}`, buscar(codigo, Number(anio))?.general?.bachillerato, nota)
const medicina = registros.filter((r) => r.anio === 2026 && r.grado === "MEDICINA")
comparar("Medicina en 2026, universidades", medicina.length, Object.keys(controles.medicina2026).length)
for (const [universidad, nota] of Object.entries(controles.medicina2026))
  comparar(`Medicina en ${universidad} en 2026`, medicina.find((r) => r.universidad === universidad)?.general?.bachillerato, nota)
const social = registros.find((r) => r.anio === 2026 && r.universidad === "ALMERÍA" && r.grado === "TRABAJO SOCIAL")
comparar("Trabajo Social en Almería en 2026, valor original", social?.general?.original, "7,120 N.P.")
comparar("Trabajo Social en Almería en 2026, Bachillerato", social?.general?.bachillerato, 5)

if (problemas.length) {
  console.error(`\nLos datos no cuadran (${problemas.length}). No se ha escrito nada:\n${problemas.join("\n")}`)
  process.exit(1)
}

// Un registro por código de petición, con el nombre, el centro y el área más recientes. Los años
// que faltan no aparecen en «notas».
const porCodigo = new Map()
for (const r of registros) {
  const previo = porCodigo.get(r.codigo)
  if (previo && previo.universidad !== r.universidad)
    console.warn(`Aviso: el código ${r.codigo} cambia de universidad en ${r.anio}`)
  porCodigo.set(r.codigo, {
    codigo: r.codigo,
    universidad: r.universidad,
    grado: r.grado,
    centro: r.centro,
    area: r.area || previo?.area || "",
    notas: { ...previo?.notas, [r.anio]: r.general },
  })
}

// Fecha real de extracción: la de esta descarga; con --sin-red se conserva la que había.
const extraido = sinRed
  ? JSON.parse(fs.readFileSync(salida, "utf8")).extraido
  : new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" })

if (!sinRed) for (const [anio, bytes] of crudos) fs.writeFileSync(path.join(carpeta, `${anio}.csv`), bytes)
const titulaciones = [...porCodigo.values()].sort((a, b) => a.codigo.localeCompare(b.codigo))
fs.writeFileSync(
  salida,
  `{\n"extraido": "${extraido}",\n"fuente": ${JSON.stringify(formulario)},\n"anios": ${JSON.stringify(anios)},\n"titulaciones": [\n${titulaciones.map((t) => JSON.stringify(t)).join(",\n")}\n]\n}\n`,
)
console.log(
  `Controles correctos: ${registros.length} registros, ${titulaciones.length} códigos, ${anios[0]}-${anios.at(-1)}. Datos extraídos el ${extraido}.`,
)
