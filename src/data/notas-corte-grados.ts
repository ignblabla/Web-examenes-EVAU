import { partesDe } from "./notas-corte-nombres"

// Grados con página propia en /notas-de-corte/<slug>/: los que se imparten en 5 o más
// universidades públicas andaluzas en 2026/2027. El resto se consulta en el buscador y en la
// página de su universidad.
//
// Tabla de equivalencias: «variantes» son los nombres exactos de la fuente (columna GRADO, el más
// reciente de cada código) que se reúnen en la misma página. Se revisa a mano, sin coincidencias
// aproximadas. Reunir no es fusionar: cada código conserva su fila, su nombre y su nota. Los
// dobles grados y los títulos distintos no se mezclan (Ingeniería del Software de Málaga;
// Finanzas, Contabilidad y Auditoría; Criminología y Seguridad…).
export interface GradoConPagina {
  slug: string
  nombre: string
  // Nombre abreviado para el title, si el completo no cabe.
  corto?: string
  variantes: string[]
}

export const gradosConPagina: GradoConPagina[] = [
  {
    slug: "administracion-y-direccion-de-empresas",
    nombre: "Administración y Dirección de Empresas",
    corto: "ADE",
    variantes: [
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS",
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS (GRUPO EN INGLÉS)",
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS (grupo formación en inglés)",
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS (grupo inglés)",
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS (BILINGÜE)",
    ],
  },
  {
    slug: "administracion-y-direccion-de-empresas-y-derecho",
    nombre: "Administración y Dirección de Empresas + Derecho",
    corto: "ADE + Derecho",
    variantes: [
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS + DERECHO",
      "ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS + DERECHO (grupo formación bilingüe)",
    ],
  },
  { slug: "biologia", nombre: "Biología", variantes: ["BIOLOGÍA"] },
  { slug: "biotecnologia", nombre: "Biotecnología", variantes: ["BIOTECNOLOGÍA"] },
  { slug: "ciencias-ambientales", nombre: "Ciencias Ambientales", variantes: ["CIENCIAS AMBIENTALES"] },
  {
    slug: "ciencias-de-la-actividad-fisica-y-del-deporte",
    nombre: "Ciencias de la Actividad Física y del Deporte",
    corto: "Actividad Física y Deporte",
    variantes: [
      "CIENCIAS DE LA ACTIVIDAD FÍSICA Y DEL DEPORTE",
      "CIENCIAS DE LA ACTIVIDAD FÍSICA Y DEL DEPORTE (ENSEÑANZA BILINGÜE)",
    ],
  },
  { slug: "derecho", nombre: "Derecho", variantes: ["DERECHO"] },
  {
    slug: "educacion-infantil",
    nombre: "Educación Infantil",
    variantes: ["EDUCACIÓN INFANTIL", "EDUCACIÓN INFANTIL (ITINERARIO BILINGÜE)"],
  },
  {
    slug: "educacion-primaria",
    nombre: "Educación Primaria",
    variantes: [
      "EDUCACIÓN PRIMARIA",
      "EDUCACIÓN PRIMARIA (FORMACIÓN BILINGÜE)",
      "EDUCACIÓN PRIMARIA (ITINERARIO BILINGÜE)",
      "EDUCACIÓN PRIMARIA (grupo formación bilingüe)",
      "EDUCACIÓN PRIMARIA - PLURILINGÜE",
    ],
  },
  { slug: "educacion-social", nombre: "Educación Social", variantes: ["EDUCACIÓN SOCIAL"] },
  { slug: "enfermeria", nombre: "Enfermería", variantes: ["ENFERMERÍA"] },
  { slug: "estudios-ingleses", nombre: "Estudios Ingleses", variantes: ["ESTUDIOS INGLESES"] },
  { slug: "filologia-hispanica", nombre: "Filología Hispánica", variantes: ["FILOLOGÍA HISPÁNICA"] },
  {
    slug: "finanzas-y-contabilidad",
    nombre: "Finanzas y Contabilidad",
    variantes: ["FINANZAS Y CONTABILIDAD", "FINANZAS Y CONTABILIDAD (GRUPO EN INGLÉS)"],
  },
  { slug: "fisica", nombre: "Física", variantes: ["FÍSICA"] },
  { slug: "fisioterapia", nombre: "Fisioterapia", variantes: ["FISIOTERAPIA"] },
  { slug: "historia", nombre: "Historia", variantes: ["HISTORIA"] },
  { slug: "historia-del-arte", nombre: "Historia del Arte", variantes: ["HISTORIA DEL ARTE"] },
  { slug: "ingenieria-electrica", nombre: "Ingeniería Eléctrica", variantes: ["INGENIERÍA ELÉCTRICA"] },
  {
    slug: "ingenieria-electronica-industrial",
    nombre: "Ingeniería Electrónica Industrial",
    corto: "Ing. Electrónica Industrial",
    variantes: ["INGENIERÍA ELECTRÓNICA INDUSTRIAL", "INGENIERÍA ELECTRÓNICA INDUSTRIAL Y AUTOMÁTICA"],
  },
  {
    // Sevilla y la Pablo de Olavide reparten la Ingeniería Informática en varios títulos o
    // menciones, todos con «Ingeniería Informática» en el nombre.
    slug: "ingenieria-informatica",
    nombre: "Ingeniería Informática",
    variantes: [
      "INGENIERÍA INFORMÁTICA",
      "INGENIERÍA INFORMÁTICA (PARS con Máster Universitario en Ingeniería Informática)",
      "INGENIERÍA INFORMÁTICA. INGENIERÍA DEL SOFTWARE",
      "INGENIERÍA INFORMÁTICA. INGENIERÍA DEL SOFTWARE (GRUPO EN INGLÉS)",
      "INGENIERÍA INFORMÁTICA. INGENIERÍA DE COMPUTADORES",
      "INGENIERÍA INFORMÁTICA. TECNOLOGÍA INFORMÁTICA",
      "INGENIERÍA INFORMÁTICA. INTELIGENCIA ARTIFICIAL",
      "INGENIERÍA INFORMÁTICA: MENCIÓN EN CIENCIA DE DATOS",
      "INGENIERÍA INFORMÁTICA: MENCIÓN EN SISTEMAS DE INFORMACIÓN",
      "INGENIERÍA INFORMÁTICA EN SISTEMAS DE INFORMACIÓN",
    ],
  },
  { slug: "ingenieria-mecanica", nombre: "Ingeniería Mecánica", variantes: ["INGENIERÍA MECÁNICA"] },
  {
    slug: "marketing-e-investigacion-de-mercados",
    nombre: "Marketing e Investigación de Mercados",
    corto: "Marketing",
    variantes: ["MARKETING E INVESTIGACIÓN DE MERCADOS", "MÁRKETING E INVESTIGACIÓN DE MERCADOS"],
  },
  { slug: "matematicas", nombre: "Matemáticas", variantes: ["MATEMÁTICAS"] },
  { slug: "medicina", nombre: "Medicina", variantes: ["MEDICINA"] },
  { slug: "psicologia", nombre: "Psicología", variantes: ["PSICOLOGÍA"] },
  { slug: "quimica", nombre: "Química", variantes: ["QUÍMICA"] },
  {
    slug: "relaciones-laborales-y-recursos-humanos",
    nombre: "Relaciones Laborales y Recursos Humanos",
    corto: "Relaciones Laborales",
    variantes: ["RELACIONES LABORALES Y RECURSOS HUMANOS", "RELACIONES LABORALES Y RECURSOS HUMANOS - VIRTUAL"],
  },
  { slug: "trabajo-social", nombre: "Trabajo Social", variantes: ["TRABAJO SOCIAL"] },
  {
    slug: "turismo",
    nombre: "Turismo",
    variantes: ["TURISMO", "TURISMO (GRUPO EN INGLÉS)", "TURISMO (ITINERARIO BILINGÜE)"],
  },
]

const porVariante = new Map(gradosConPagina.flatMap((g) => g.variantes.map((v) => [v, g] as const)))

export const paginaDeGrado = (original: string) => porVariante.get(original)

// ¿Es un doble grado en el que una de las titulaciones es la de esa página?
export function dobleCon(original: string, grado: GradoConPagina) {
  const partes = partesDe(original)
  if (partes.length < 2 || porVariante.get(original) === grado) return false
  const suyas = new Set(grado.variantes.map((v) => partesDe(v).join(" + ")))
  return partes.some((p) => suyas.has(p))
}

// Otras formas de buscar un grado (siglas y nombres de uso común), solo para el buscador.
export const alias: [RegExp, string][] = [
  [/ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS/, "ade"],
  [/ACTIVIDAD FÍSICA Y DEL DEPORTE/, "inef cafd cafyd"],
  [/EDUCACIÓN (?:INFANTIL|PRIMARIA)/, "magisterio"],
  [/TELECOMUNICACIÓN/, "teleco"],
  [/RELACIONES LABORALES/, "rrll"],
]
