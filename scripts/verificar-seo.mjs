// Comprueba el SEO on-page del HTML generado (dist/): title, descripción, encabezados,
// canonical, Open Graph, JSON-LD, migas de pan, enlaces internos, imágenes, sitemap y,
// en los exámenes, soluciones, idioma y enlaces relacionados.
// Uso: npm run seo  (compila y verifica)  ·  node scripts/verificar-seo.mjs [carpeta]
import fs from "node:fs"
import path from "node:path"
import { gzipSync } from "node:zlib"
import { sinSitemap } from "../src/data/sin-sitemap.mjs"

const dist = process.argv[2] ?? "dist"
if (!fs.existsSync(path.join(dist, "sitemap-0.xml"))) {
  console.error(`No hay un sitio compilado en ${dist}/. Ejecuta antes: npm run build`)
  process.exit(1)
}

// Tipos de schema.org que usa la web; uno distinto suele ser un error de escritura.
const TIPOS_SCHEMA = new Set([
  "Organization",
  "Person",
  "WebSite",
  "EducationalAudience",
  "CollegeOrUniversity",
  "EducationalOccupationalCredential",
  "Article",
  "LearningResource",
  "CollectionPage",
  "ProfilePage",
  "ContactPage",
  "ItemList",
  "ListItem",
  "BreadcrumbList",
  "Thing",
  "FAQPage",
  "Question",
  "Answer",
])

const listar = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? listar(path.join(dir, e.name))
      : e.name.endsWith(".html")
        ? [path.join(dir, e.name)]
        : [],
  )
const relativa = (f) => "/" + path.relative(dist, f).replace(/\\/g, "/")
const archivos = listar(dist)
const existentes = new Set(archivos.map(relativa))
const todas = archivos.map((f) => ({
  ruta: relativa(f).replace(/index\.html$/, ""),
  html: fs.readFileSync(f, "utf8"),
}))
// Las redirecciones son páginas con meta refresh: las de astro.config.mjs (antiguas páginas de
// tema, inmediatas) y las de los exámenes aún sin publicar (src/data/borrador.ts, con 1 segundo
// de espera, temporales). Se comprueban aparte: destino que existe, noindex, fuera del sitemap y
// sin ningún enlace que llegue a ellas.
const destinoDe = (html) => html.match(/<meta http-equiv="refresh" content="\d+;url=([^"]+)"/)?.[1]
const redirecciones = todas.filter((p) => destinoDe(p.html))
const paginas = todas.filter((p) => !destinoDe(p.html))

const decodificar = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
const extraer = (html, re) => decodificar(html.match(re)?.[1] ?? "")

const sitemap = fs.readFileSync(path.join(dist, "sitemap-0.xml"), "utf8")
const enSitemap = new Set(
  [...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]),
)

function enlaceExiste(href) {
  const ruta = href.split(/[?#]/)[0]
  if (!ruta) return true
  const archivo = path.join(dist, ruta)
  if (fs.existsSync(archivo) && fs.statSync(archivo).isFile()) return true
  return existentes.has(ruta.replace(/\/?$/, "/") + "index.html")
}

const problemas = []
const titulos = new Map()
const descripciones = new Map()
const entrantes = new Map()
let soluciones = 0

for (const { ruta, html } of paginas) {
  const aviso = (texto) => problemas.push(`${ruta}: ${texto}`)
  const title = extraer(html, /<title>([^<]*)<\/title>/)
  const descripcion = extraer(html, /<meta name="description" content="([^"]*)"/)
  const noindex = extraer(html, /<meta name="robots" content="([^"]*)"/).includes("noindex")
  const canonical = extraer(html, /<link rel="canonical" href="([^"]*)"/)

  // Metadatos
  if (noindex) {
    if (enSitemap.has(ruta)) aviso("noindex pero está en el sitemap")
  } else {
    if (title.length < 30 || title.length > 60) aviso(`title de ${title.length} caracteres: ${title}`)
    if (descripcion.length < 120 || descripcion.length > 160)
      aviso(`descripción de ${descripcion.length} caracteres: ${descripcion}`)
    titulos.set(title, [...(titulos.get(title) ?? []), ruta])
    descripciones.set(descripcion, [...(descripciones.get(descripcion) ?? []), ruta])
    if (!canonical) aviso("sin canonical")
    if (sinSitemap.includes(ruta)) {
      if (enSitemap.has(ruta)) aviso("debería estar fuera del sitemap (sinSitemap)")
    } else if (!enSitemap.has(ruta)) aviso("indexable pero fuera del sitemap")
  }
  if (canonical && !canonical.endsWith(ruta)) aviso(`canonical que no apunta a sí misma: ${canonical}`)
  if (!/<meta property="og:image" content="https:\/\/[^"]+"/.test(html)) aviso("sin og:image")
  if (!/<meta name="twitter:card"/.test(html)) aviso("sin twitter:card")

  // Encabezados: un solo H1 y sin saltos de nivel.
  const niveles = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]))
  const h1 = niveles.filter((n) => n === 1).length
  if (h1 !== 1) aviso(`${h1} H1`)
  niveles.forEach((n, i) => {
    if (i > 0 && n > niveles[i - 1] + 1) aviso(`salto de H${niveles[i - 1]} a H${n}`)
  })

  // Datos estructurados
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let datos
    try {
      datos = JSON.parse(json)
    } catch (error) {
      aviso(`JSON-LD inválido: ${error.message}`)
      continue
    }
    if (datos["@context"] !== "https://schema.org") aviso("JSON-LD sin @context de schema.org")
    const recorrer = (nodo) => {
      if (Array.isArray(nodo)) return nodo.forEach(recorrer)
      if (!nodo || typeof nodo !== "object") return
      for (const tipo of [nodo["@type"]].flat().filter(Boolean))
        if (!TIPOS_SCHEMA.has(tipo)) aviso(`tipo de schema.org desconocido: ${tipo}`)
      Object.values(nodo).forEach(recorrer)
    }
    recorrer(datos)
  }

  // Migas de pan en las páginas interiores, visibles y en JSON-LD.
  if (ruta !== "/" && ruta !== "/404.html") {
    if (!html.includes('"BreadcrumbList"')) aviso("sin BreadcrumbList")
    if (!html.includes('class="breadcrumb"')) aviso("sin migas de pan visibles")
  }

  // Enlaces internos
  for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
    if (!enlaceExiste(href)) aviso(`enlace roto: ${href}`)
    const destino = href.split(/[?#]/)[0]
    if (destino && destino !== ruta) entrantes.set(destino, (entrantes.get(destino) ?? 0) + 1)
  }

  // Imágenes
  for (const [img] of html.matchAll(/<img [^>]*>/g)) {
    if (!/ alt=/.test(img)) aviso(`imagen sin alt: ${img.slice(0, 80)}`)
    if (!/ width=/.test(img) || !/ height=/.test(img)) aviso(`imagen sin width/height: ${img.slice(0, 80)}`)
  }

  // Exámenes de idiomas: soluciones, idioma del enunciado, bloques y enlaces relacionados.
  if (/^\/(ingles|frances)\/\d{4}\/[a-z0-9-]+\/$/.test(ruta)) {
    // La clase puede llevar modificadores, como "solution solution--plegable".
    const n = (html.match(/class="solution(?: [^"]*)?"/g) ?? []).length
    soluciones += n
    if (n === 0) aviso("examen sin soluciones")
    if (!/class="official-statement[^"]*" lang="(en|fr)"/.test(html)) aviso("enunciado sin lang")
    if (!/class="solution(?: [^"]*)?" lang="es"/.test(html)) aviso("soluciones sin lang=\"es\"")
    if (!html.includes('<h2 class="official-block')) aviso("bloques del examen sin H2")
    if (!html.includes('id="sigue-practicando"')) aviso("sin enlaces relacionados")
  }
}

// Notas de corte: que estén todas las páginas y que ninguna pierda la fuente, la fecha de
// extracción, el formato de las notas (coma y tres decimales) o la accesibilidad de las tablas.
const datosNotas = JSON.parse(fs.readFileSync("src/data/notas-de-corte.json", "utf8"))
const deNotas = paginas.filter((p) => p.ruta.startsWith("/notas-de-corte/"))
const universidadesNotas = deNotas.filter((p) => p.ruta.startsWith("/notas-de-corte/universidad-"))
if (!deNotas.some((p) => p.ruta === "/notas-de-corte/")) problemas.push("/notas-de-corte/: no existe")
if (universidadesNotas.length !== 9)
  problemas.push(`/notas-de-corte/: ${universidadesNotas.length} páginas de universidad en lugar de 9`)
for (const { ruta, html } of deNotas) {
  const aviso = (texto) => problemas.push(`${ruta}: ${texto}`)
  if (!html.includes("Información obtenida del Portal de la Junta de Andalucía")) aviso("sin la fuente de los datos")
  if (!html.includes("g_not_cor_anteriores_top.php")) aviso("sin enlace al buscador oficial")
  if (!html.includes(`<time datetime="${datosNotas.extraido}">`)) aviso("sin la fecha de extracción")
  if (!sitemap.includes(`${ruta}</loc><lastmod>${datosNotas.extraido}`)) aviso("lastmod distinto de la fecha de los datos")
  for (const [, nota] of html.matchAll(/<span class="nota">([^<]*)</g))
    if (!/^(?:[5-9]|1[0-4]),\d{3}$/.test(nota.trim())) aviso(`nota con formato incorrecto: ${nota}`)
  // Las tablas de la plantilla del buscador están vacías hasta que se usa.
  for (const [tabla] of html.replace(/<template[\s\S]*?<\/template>/g, "").matchAll(/<table[\s\S]*?<\/table>/g)) {
    if (!/<caption[^>]*>\s*\S/.test(tabla)) aviso("tabla sin caption")
    if (/<th(?![^>]* scope=)[\s>]/.test(tabla)) aviso("th sin scope")
  }
}
const buscadorNotas = path.join(dist, "notas-de-corte/datos.json")
if (!fs.existsSync(buscadorNotas)) problemas.push("/notas-de-corte/datos.json: no existe")
else {
  const kb = gzipSync(fs.readFileSync(buscadorNotas)).length / 1024
  if (kb >= 60) problemas.push(`/notas-de-corte/datos.json: ${kb.toFixed(1)} KB con gzip (máximo 60)`)
}

// Calculadoras permitidas: que no pierda el aviso, las fuentes de cada modelo ni la accesibilidad de
// las tablas, y que ningún texto presente un modelo como autorizado (la Junta no publica una lista).
const calculadoras = paginas.find((p) => p.ruta === "/calculadoras-permitidas-pau-andalucia/")
if (!calculadoras) problemas.push("/calculadoras-permitidas-pau-andalucia/: no existe")
else {
  const { ruta, html } = calculadoras
  const aviso = (texto) => problemas.push(`${ruta}: ${texto}`)
  const texto = html.replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, " ").replace(/\s+/g, " ")
  if (!texto.includes("Valoración orientativa nuestra a partir de los datos del fabricante. La Junta no publica una lista de modelos"))
    aviso("sin el aviso de valoración orientativa")
  for (const frase of [/modelos? autorizad/i, /lista oficial/i, /100\s?% permitid/i])
    if (frase.test(texto)) aviso(`frase no permitida: ${frase}`)
  for (const pdf of ["NotaInformativa_UsoCalculadoras.pdf", "Material_Permitido_Final_27_28.pdf", "BOJA25-242-00024-16784-01_00330382.pdf"])
    if (!html.includes(pdf)) aviso(`sin enlace a ${pdf}`)
  const revisado = html.match(/article:modified_time" content="(\d{4}-\d{2}-\d{2})/)?.[1]
  if (!revisado || !sitemap.includes(`${ruta}</loc><lastmod>${revisado}`)) aviso("lastmod distinto de la fecha de la página")
  const tablas = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map(([t]) => t)
  if (tablas.length !== 2) aviso(`${tablas.length} tablas en lugar de 2`)
  for (const tabla of tablas) {
    if (!/<caption[^>]*>\s*\S/.test(tabla)) aviso("tabla sin caption")
    if (/<th(?![^>]* scope=)[\s>]/.test(tabla)) aviso("th sin scope")
  }
  if ((html.match(/class="si-no si-no--si"/g) ?? []).length !== 9) aviso("no hay 9 asignaturas con calculadora")
  const filas = [...html.matchAll(/<tr[^>]* data-modelo="([^"]*)"[\s\S]*?<\/tr>/g)]
  const modelos = filas.flatMap(([, m]) => m.split("|"))
  if (modelos.length < 12 || modelos.length > 20) aviso(`${modelos.length} modelos (entre 12 y 20)`)
  for (const [fila, nombre] of filas) {
    if (!/href="https:\/\/(www\.edu-casio\.es|hpcalcs\.com|education\.ti\.com)\//.test(fila)) aviso(`${nombre}: sin fuente del fabricante`)
    if (!/class="valoracion valoracion--(cumple|consulta|ecuaciones|no)"/.test(fila)) aviso(`${nombre}: sin valoración`)
    if (fila.includes("valoracion--consulta") && !fila.includes("<strong>Duda:</strong>")) aviso(`${nombre}: sin decir qué función genera la duda`)
  }
}

for (const [title, rutas] of titulos)
  if (rutas.length > 1) problemas.push(`title repetido "${title}": ${rutas.join(", ")}`)
for (const [, rutas] of descripciones)
  if (rutas.length > 1) problemas.push(`descripción repetida: ${rutas.join(", ")}`)
for (const { ruta, html } of redirecciones) {
  const destino = destinoDe(html)
  if (!existentes.has(`${destino}index.html`)) problemas.push(`${ruta}: redirige a ${destino}, que no existe`)
  else if (destinoDe(todas.find((p) => p.ruta === destino)?.html ?? "")) problemas.push(`${ruta}: redirige a otra redirección`)
  if (!/<meta name="robots" content="noindex[^"]*">/.test(html)) problemas.push(`${ruta}: redirección sin noindex`)
  if (enSitemap.has(ruta)) problemas.push(`${ruta}: redirección en el sitemap`)
  if (entrantes.has(ruta)) problemas.push(`${ruta}: redirección enlazada desde ${entrantes.get(ruta)} páginas`)
}

for (const ruta of enSitemap)
  if (ruta !== "/" && !entrantes.get(ruta)) problemas.push(`${ruta}: página huérfana (nadie la enlaza)`)

console.log(
  `${paginas.length} páginas · ${redirecciones.length} redirecciones · ${enSitemap.size} en el sitemap · ${soluciones} soluciones en los exámenes`,
)
if (problemas.length) {
  console.log(`\n${problemas.length} problemas:\n${problemas.join("\n")}`)
  process.exit(1)
}
console.log("Sin problemas de SEO on-page.")
