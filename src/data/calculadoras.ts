// Calculadoras en la PAU de Andalucía (/calculadoras-permitidas-pau-andalucia/): requisitos,
// asignaturas, sanciones y modelos. Cada dato lleva su fuente (campo `fuentes`, claves de `fuentes`)
// y cada fuente, su curso y el día en que se consultó. Nada sale de tiendas, academias ni webs de
// calculadoras. Los PDF consultados están copiados en fuentes/calculadoras-2027/ (fuera de git).
//
// Regla de la página: la Junta no publica una lista de modelos, así que ningún modelo se presenta
// como autorizado. Lo comprueba scripts/verificar-seo.mjs.
//
// Qué revisar cada curso: ver "Calculadoras permitidas" en CLAUDE.md.

export const rutaCalculadoras = "/calculadoras-permitidas-pau-andalucia/"

export const calculadoras = {
  anio: 2027,
  curso: "2026-2027",
  // Día en que se publicó la página y última vez que se revisaron todas las fuentes.
  publicado: "2026-12-24",
  actualizado: "2026-12-24",
  // Se pone a false cuando salga en el BOJA el extracto de normativa de la PAU 2026-2027 (apartado
  // 7.4 en el del curso anterior). El 24 de diciembre de 2026 se revisó del BOJA 222 al 247: no está.
  pendienteNormativa: true,
}

export interface Fuente {
  nombre: string
  curso: string
  url: string
  consultado: string
  // Aclaración que se ve en la lista de fuentes.
  nota?: string
}

const consultado = "2026-12-24"
const sguit = "https://www.juntadeandalucia.es/economiaconocimientoempresasyuniversidad/sguit"
const orientacion = (asignatura: string, archivo: string): Fuente => ({
  nombre: `Orientaciones de ${asignatura}`,
  curso: "2026-2027",
  url: `${sguit}/examanes_anios_anteriores/selectividad/sel_2026-2027-Orientaciones_${archivo}.pdf`,
  consultado,
})

export const fuentes = {
  nota: {
    nombre: "Nota informativa sobre el uso de calculadoras (Comisión Coordinadora Interuniversitaria de Andalucía)",
    curso: "no lo indica",
    url: `${sguit}/documentacion/NotaInformativa_UsoCalculadoras.pdf`,
    consultado,
    nota: "La nota no lleva fecha; el archivo del servidor es del 9 de noviembre de 2026.",
  },
  material: {
    nombre: "Material permitido en la realización de cada examen",
    curso: "2026-2027",
    url: `${sguit}/documentacion/Material_Permitido_Final_27_28.pdf`,
    consultado,
    nota: "Es la versión que enlaza la web de la Junta; el archivo del servidor es del 1 de diciembre de 2026.",
  },
  materialNoviembre: {
    nombre: "Material permitido, versión anterior",
    curso: "2026-2027",
    url: `${sguit}/documentacion/Material_Permitido_Final.pdf`,
    consultado,
    nota: "El archivo del servidor es del 9 de noviembre de 2026.",
  },
  material2526: {
    nombre: "Información sobre el material permitido en la PAU",
    curso: "2025-2026",
    url: `${sguit}/documentacion/PEvAU_Informaci%C3%B3n_sobre_el_material_permitido_en_la_PAU.pdf`,
    consultado,
  },
  normativa2526: {
    nombre: "Extracto de la normativa y organización de la prueba, apartado 7.4 (BOJA n.º 242, de 17 de diciembre de 2025)",
    curso: "2025-2026",
    url: "https://www.juntadeandalucia.es/eboja/2025/242/BOJA25-242-00024-16784-01_00330382.pdf",
    consultado,
    nota: "Es la última normativa completa publicada.",
  },
  matematicas: orientacion("Matemáticas II", "matematicas"),
  aplicadas: orientacion("Matemáticas Aplicadas a las Ciencias Sociales II", "matematicas_aplicadas"),
  fisica: orientacion("Física", "fisica"),
  quimica: orientacion("Química", "quimica"),
  generales: orientacion("Ciencias Generales", "ciencias_generales"),
  empresa: orientacion("Empresa y Diseño de Modelos de Negocio", "empresa_diseno"),
  dibujo: orientacion("Dibujo Técnico II", "dibujo_tecnico"),
  dibujoAplicado: orientacion("Dibujo Técnico Aplicado a las Artes Plásticas y al Diseño II", "dibujo_tecnico_aplicado"),
  // "tecnnologia" está así, con dos enes, en la web de la Junta.
  tecnologia: orientacion("Tecnología e Ingeniería II", "tecnnologia_ingenieria"),
  biologia: orientacion("Biología", "biologia"),
} satisfies Record<string, Fuente>

// Fuera de la lista de fuentes oficiales: la federación de profesorado que anunció la impugnación.
export const fespm = {
  nombre: "comunicado de la FESPM",
  url: "https://fespm.es/la-fespm-exige-el-fin-de-las-restricciones-obsoletas-a-las-calculadoras-en-la-pau-de-andalucia/",
  fecha: "2026-11-11",
  consultado,
}

export type ClaveFuente = keyof typeof fuentes

export interface AsignaturaCalculadora {
  nombre: string
  permitida: boolean
  detalle: string
  // Slugs de las asignaturas de la web a las que corresponde.
  asignaturas?: string[]
  fuentes: ClaveFuente[]
}

// Las 9 con «SÍ» en la columna de calculadoras del documento de material 2026-2027, que coinciden con
// sus orientaciones. El detalle recoge lo que cada una añade o cambia.
export const asignaturasCalculadora: AsignaturaCalculadora[] = [
  {
    nombre: "Matemáticas II",
    permitida: true,
    detalle: "No se pueden prestar calculadoras durante el examen. Justifica todos los procesos, aunque la uses.",
    asignaturas: ["matematicas-ii"],
    fuentes: ["material", "matematicas"],
  },
  {
    nombre: "Matemáticas Aplicadas a las Ciencias Sociales II",
    permitida: true,
    detalle: "Si un resultado sale directamente de la calculadora, explica con todo detalle los pasos para obtenerlo sin ella.",
    asignaturas: ["matematicas-aplicadas"],
    fuentes: ["material", "aplicadas"],
  },
  {
    nombre: "Física",
    permitida: true,
    detalle: "También puedes llevar regla graduada y compás.",
    asignaturas: ["fisica"],
    fuentes: ["material", "fisica"],
  },
  {
    nombre: "Química",
    permitida: true,
    detalle: "Sus orientaciones hablan de calculadora científica y añaden que tampoco pueda recibir datos.",
    fuentes: ["material", "quimica"],
  },
  {
    nombre: "Ciencias Generales",
    permitida: true,
    detalle: "Sus orientaciones solo dicen «no programable», pero el documento de material pide lo mismo que en las demás.",
    fuentes: ["material", "generales"],
  },
  {
    nombre: "Empresa y Diseño de Modelos de Negocio",
    permitida: true,
    detalle: "Sin condiciones añadidas.",
    fuentes: ["material", "empresa"],
  },
  {
    nombre: "Dibujo Técnico II",
    permitida: true,
    detalle: "Sin condiciones añadidas.",
    fuentes: ["material", "dibujo"],
  },
  {
    nombre: "Dibujo Técnico Aplicado a las Artes Plásticas y al Diseño II",
    permitida: true,
    detalle: "Sin condiciones añadidas.",
    fuentes: ["material", "dibujoAplicado"],
  },
  {
    nombre: "Tecnología e Ingeniería II",
    permitida: true,
    detalle: "En 2025-2026 se pedía «monolínea» (de una sola línea). En los documentos de 2026-2027 ya no aparece.",
    fuentes: ["material", "tecnologia", "material2526"],
  },
  {
    nombre: "Biología",
    permitida: false,
    detalle: "Sus orientaciones la prohíben de forma expresa.",
    fuentes: ["material", "biologia"],
  },
  {
    nombre: "Lengua Extranjera II",
    permitida: false,
    detalle: "En ninguno de sus idiomas: alemán, francés, inglés, italiano y portugués.",
    asignaturas: ["ingles", "frances"],
    fuentes: ["material"],
  },
  {
    nombre: "El resto de asignaturas",
    permitida: false,
    detalle:
      "Análisis Musical II, Artes Escénicas II, Coro y Técnica Vocal II, Dibujo Artístico II, Diseño, Fundamentos Artísticos, Geografía, Geología y Ciencias Ambientales, Griego II, Historia de España, Historia de la Filosofía, Historia de la Música y de la Danza, Historia del Arte, Latín II, Lengua Castellana y Literatura II, Literatura Dramática, Movimientos Culturales y Artísticos, y Técnicas de Expresión Gráfico-Plásticas.",
    fuentes: ["material"],
  },
]

export const conCalculadora = asignaturasCalculadora.filter((a) => a.permitida)

// Asignaturas de la web cuyas orientaciones enlazan esta página.
export const usaCalculadora = (slug: string) => conCalculadora.some((a) => a.asignaturas?.includes(slug))

// ---------- Modelos ----------

export const valoraciones = {
  cumple: "Cumple los requisitos según el fabricante",
  consulta: "Consúltalo antes",
  ecuaciones: "No cumple según la nota informativa de la Junta",
  no: "No cumple",
} as const

export interface Modelo {
  marca: string
  modelos: string[]
  // Qué dice el fabricante de cada función. "No" quiere decir que no la incluye en sus datos.
  programable: string
  grafica: string
  datos: string
  ecuaciones: string
  otras: string
  valoracion: keyof typeof valoraciones
  motivo: string
  // Solo en "consulta", y obligatorio: las funciones concretas que generan la duda.
  duda?: string
  // Solo webs y manuales del fabricante, consultados el día de `calculadoras.actualizado`.
  fuentes: { nombre: string; url: string }[]
}

const casio = "https://www.edu-casio.es"
const guias = `${casio}/wp-content/uploads`
const memorias = "Solo memorias numéricas"

// Criterio de valoración, en este orden:
// 1. Gráfica, programable o que pasa datos a otros aparatos: "no".
// 2. Resuelve ecuaciones (también sistemas): "ecuaciones".
// 3. Tiene otra función que la nota podría considerar avanzada (tabla de funciones, QR…): "consulta".
// 4. Nada de lo anterior en los datos del fabricante: "cumple".
// Las memorias numéricas y la estadística las tienen casi todas y no cambian la valoración.
// Sin una fuente del fabricante que se pueda abrir, el modelo no entra. Máximo 20 modelos.
export const modelos: Modelo[] = [
  {
    // Ficha: 240 funciones, 8 memorias de constantes y 1 de medias. Guía: modos COMP, SD y REG.
    marca: "Casio",
    modelos: ["fx-82MS", "fx-82MS-2"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "No",
    otras: "No constan",
    valoracion: "cumple",
    motivo: "Su guía no recoge ninguna de esas funciones.",
    fuentes: [
      { nombre: "Ficha", url: `${casio}/calculadora/fx-82ms/` },
      { nombre: "Guía (PDF)", url: `${guias}/2020/01/fx-82MS2_guia.pdf` },
    ],
  },
  {
    // La guía es común con la fx-95ES PLUS: EQN, INEQ y RATIO son "fx-95ES PLUS solamente".
    marca: "Casio",
    modelos: ["fx-82ES PLUS", "fx-85ES PLUS"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "No",
    otras: "Tabla de valores de una función",
    valoracion: "consulta",
    duda: "la tabla de valores de una función.",
    motivo: "La nota excluye «otros cálculos más complejos» y no dice cuáles son.",
    fuentes: [
      { nombre: "Guía (PDF)", url: `${guias}/2019/12/fx-82-85-95-350ES-PLUS-Gu%C2%B0a-del-usuario.pdf` },
    ],
  },
  {
    // Guía: modos Calcular, Estadística, Tabla ("una o dos funciones") y Verificar.
    marca: "Casio",
    modelos: ["fx-82SP X II", "fx-85SP X II"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "No",
    otras: "Tabla de valores de una o dos funciones. Modo Verificar: dice si una igualdad o desigualdad es cierta",
    valoracion: "consulta",
    duda: "la tabla de valores de funciones y el modo Verificar, que comprueba igualdades y desigualdades.",
    motivo: "La nota excluye «otros cálculos más complejos» y no dice cuáles son.",
    fuentes: [{ nombre: "Guía (PDF)", url: `${guias}/2020/01/fx-85-82-350spxii_guia.pdf` }],
  },
  {
    // Certificado: "ESTOS MODELOS NO RESUELVEN: ecuaciones, cálculos matriciales, integrales,
    // derivadas"; "NO son gráficas"; "NO almacenan datos alfanuméricos ni los transmiten".
    // Guía: QR Code, f(x) y g(x), Verificar y Math Box (Recta real: máximo de tres ecuaciones o
    // inecuaciones).
    marca: "Casio",
    modelos: ["fx-82SP CW", "fx-85SP CW"],
    programable: "No",
    grafica: "No",
    datos: "Memorias numéricas y código QR que se lee con el móvil. Casio certifica que no guardan datos alfanuméricos ni los transmiten",
    ecuaciones: "No, según el certificado de Casio",
    otras: "Tabla de valores, registro de f(x) y g(x), Verificar y «Recta real» (representa en una recta hasta tres ecuaciones o inecuaciones)",
    valoracion: "consulta",
    duda: "la tabla de valores, el registro de f(x) y g(x), Verificar, la «Recta real» y el código QR.",
    motivo: "La nota excluye «otros cálculos más complejos» sin decir cuáles son, y no menciona los códigos QR.",
    fuentes: [
      { nombre: "Guía (PDF)", url: `${guias}/2024/10/Guia-del-usuario-fx-82sp-cw-fx-85sp-cw.pdf` },
      { nombre: "Certificado (PDF)", url: `${guias}/2023/09/certificado_calculadora-82-85SPCW.pdf` },
    ],
  },
  {
    // Guía: modos EQN, SOLVE, MATRIX, VECTOR, CMPLX, BASE-N y TABLE; teclas ∫ y d/dx.
    marca: "Casio",
    modelos: ["fx-570ES PLUS", "fx-991ES PLUS"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "Sí (modo EQN y función SOLVE)",
    otras: "Matrices, vectores, números complejos, integrales, derivadas y tabla de valores",
    valoracion: "ecuaciones",
    motivo: "Resuelve ecuaciones.",
    fuentes: [{ nombre: "Guía (PDF)", url: `${guias}/2020/11/fx-570-991ES-PLUS-Gui%CC%81a-del-usuario.pdf` }],
  },
  {
    // Guía: Ecuación/Func, Inecuación, SOLVE, Matriz, Vector, Complejos, Distribución, Hoja de cálculo.
    marca: "Casio",
    modelos: ["fx-570SP X II", "fx-991SP X II"],
    programable: "No",
    grafica: "No",
    datos: "Memorias numéricas, hoja de cálculo y código QR que se lee con el móvil",
    ecuaciones: "Sí (ecuaciones, sistemas, inecuaciones y SOLVE)",
    otras: "Matrices, vectores, números complejos, integrales, derivadas, distribuciones y tabla de valores",
    valoracion: "ecuaciones",
    motivo: "Resuelve ecuaciones.",
    fuentes: [{ nombre: "Guía (PDF)", url: `${guias}/2020/01/fx-570_991SP_X_II_ES_GUIA.pdf` }],
  },
  {
    // Certificado: "ESTOS MODELOS NO PERMITEN: almacenar programas o datos, realizar cálculo
    // simbólico, gráficas de funciones, resolución gráfica, comunicación con el exterior".
    marca: "Casio",
    modelos: ["fx-570SP CW", "fx-991SP CW"],
    programable: "No",
    grafica: "No",
    datos: "Memorias numéricas, hoja de cálculo y código QR que se lee con el móvil. Casio certifica que no guardan programas o datos ni se comunican con el exterior",
    ecuaciones: "Sí (ecuaciones, sistemas, inecuaciones y Resolver)",
    otras: "Matrices, vectores, números complejos, integrales, derivadas, distribuciones y tabla de valores",
    valoracion: "ecuaciones",
    motivo: "Resuelve ecuaciones.",
    fuentes: [
      { nombre: "Guía (PDF)", url: `${guias}/2024/10/Guia-del-usuario-fx-991sp-cw-fx-570sp-cw.pdf` },
      { nombre: "Certificado (PDF)", url: `${guias}/2023/09/certificado_calculadora-570-991SPCW.pdf` },
    ],
  },
  {
    // Ficha: "Las calculadoras programables no permiten visualizar gráficas". Guía: modo LINK.
    marca: "Casio",
    modelos: ["fx-5800P"],
    programable: "Sí",
    grafica: "No",
    datos: "Sí: guarda programas y pasa datos a otra fx-5800P",
    ecuaciones: "Sí",
    otras: "Matrices, números complejos, integrales y derivadas",
    valoracion: "no",
    motivo: "Es programable y transmite datos.",
    fuentes: [
      { nombre: "Ficha", url: `${casio}/calculadora/fx-5800p/` },
      { nombre: "Guía (PDF)", url: `${guias}/2020/01/fx-5800P_ES_guia.pdf` },
    ],
  },
  {
    marca: "Casio",
    modelos: ["fx-CG50"],
    programable: "Sí (Python)",
    grafica: "Sí",
    datos: "Sí: memoria, hoja de cálculo y conexión al ordenador",
    ecuaciones: "Sí (hasta grado 6 y sistemas de hasta 6 incógnitas)",
    otras: "Matrices, vectores, números complejos e integrales",
    valoracion: "no",
    motivo: "Es gráfica y programable.",
    fuentes: [{ nombre: "Ficha", url: `${casio}/calculadora/fx-cg50/` }],
  },
  {
    // Guía: modos COMP, SD y REG; memoria M y variables.
    marca: "HP",
    modelos: ["HP 10s+"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "No",
    otras: "No constan",
    valoracion: "cumple",
    motivo: "Su guía no recoge ninguna de esas funciones.",
    fuentes: [{ nombre: "Guía (PDF)", url: "https://hpcalcs.com/downloads/HP10s+_user_guide_Spanish_SP.pdf" }],
  },
  {
    // Guía: "es posible resolver ecuaciones lineales simultáneas con hasta tres incógnitas".
    marca: "HP",
    modelos: ["HP 300s+"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "Sí (sistemas lineales de hasta 3 incógnitas)",
    otras: "Tabla de valores de una función",
    valoracion: "ecuaciones",
    motivo: "Resuelve sistemas de ecuaciones.",
    fuentes: [{ nombre: "Guía (PDF)", url: "https://hpcalcs.com/downloads/HP300s+_User%20Guide_Espanol_SP.pdf" }],
  },
  {
    // Ojo: "EOS, sistema operativo de ecuaciones" es el nombre de su orden de operaciones.
    marca: "Texas Instruments",
    modelos: ["TI-30X IIS"],
    programable: "No",
    grafica: "No",
    datos: memorias,
    ecuaciones: "No",
    otras: "No constan",
    valoracion: "cumple",
    motivo: "Su ficha no recoge ninguna de esas funciones.",
    fuentes: [
      { nombre: "Ficha", url: "https://education.ti.com/es/products/calculators/scientific-calculators/ti-30x-iis.html" },
    ],
  },
  {
    marca: "Texas Instruments",
    modelos: ["TI-84 Plus"],
    programable: "Sí (TI-Basic)",
    grafica: "Sí",
    datos: "Sí: memoria y conexión USB al ordenador",
    ecuaciones: "Sí",
    otras: "Matrices, integrales y derivadas",
    valoracion: "no",
    motivo: "Es gráfica y programable.",
    fuentes: [
      { nombre: "Ficha", url: "https://education.ti.com/es/products/calculators/graphing-calculators/ti-84-plus.html" },
    ],
  },
]

export const totalModelos = modelos.flatMap((m) => m.modelos).length
for (const m of modelos)
  if ((m.valoracion === "consulta") !== Boolean(m.duda)) throw new Error(`Calculadoras: revisa la duda de ${m.modelos.join(" y ")}`)
if (totalModelos > 20) throw new Error(`Calculadoras: ${totalModelos} modelos (máximo 20)`)
