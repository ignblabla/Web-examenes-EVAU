// Cómo se escriben en la web los nombres que la Junta publica en mayúsculas en las notas de corte
// ("ADMINISTRACIÓN Y DIRECCIÓN DE EMPRESAS" → "Administración y Dirección de Empresas"). Solo
// cambia la presentación: src/data/notas-de-corte.json conserva el nombre original.

// Erratas y variantes de tilde de la fuente que se corrigen al mostrar el nombre.
const erratas: [string, string][] = [
  ["BILI NGÜE", "BILINGÜE"],
  ["PSICOLOGIA", "PSICOLOGÍA"],
  ["FRANCES +", "FRANCÉS +"],
  ["GESTION CULTURAL", "GESTIÓN CULTURAL"],
  ["MÁRKETING", "MARKETING"],
  ["NAÚTICA", "NÁUTICA"],
  // El artículo forma parte del nombre del centro.
  ["MAGISTERIO LA INMACULADA", "MAGISTERIO La INMACULADA"],
  ["CC AMBIENTALES", "CIENCIAS AMBIENTALES"],
  ["ADM. PUB.", "ADMINISTRACIÓN PÚBLICA"],
]

// Abreviaturas de los centros. El orden importa: las más largas, antes.
const abreviaturas: [RegExp, string][] = [
  [/ \((?:ADSCRITO|ADS\.?)\)/g, " (adscrito)"],
  [/ \(ALG\)/g, " (ALGECIRAS)"],
  [/ DE ALGECIRAS ETSIA$/g, " DE ALGECIRAS"],
  [/^FAC\. CIENCIAS\. ECON\. Y EMP\./g, "FACULTAD DE CIENCIAS ECONÓMICAS Y EMPRESARIALES"],
  [/\bCC\. ECON\. Y EMPRES\./g, "CIENCIAS ECONÓMICAS Y EMPRESARIALES"],
  [/\bCIENCIAS ECON\. Y EMPRES\./g, "DE CIENCIAS ECONÓMICAS Y EMPRESARIALES"],
  [/\bF(?:AC)?\. (DE )?/g, "FACULTAD DE "],
  [/\bCC\. /g, "CIENCIAS "],
  [/\bE\.T\.S\. (?:DE )?/g, "ESCUELA TÉCNICA SUPERIOR DE "],
  [/^E\. POLITÉCNICA/g, "ESCUELA POLITÉCNICA"],
  [/\bS\.A\.S\./g, "SAS"],
  [/^FACULTAD CIENCIAS/g, "FACULTAD DE CIENCIAS"],
]

const siglas = new Set(["PARS", "UJA", "UGR", "UPO", "UNIFI", "EUSA", "ETEA", "FISIDEC", "SAS"])
const menores = new Set(
  "A AL CON DE DEL E EL EN IN LA LAS LOS PARA POR SU SUS Y".split(" "),
)
// Dentro de un paréntesis van en minúscula las palabras que describen el grupo o la modalidad.
const deGrupo = new Set(
  "GRUPO INGLÉS FORMACIÓN BILINGÜE ENSEÑANZA ITINERARIO DUAL VIRTUAL MODALIDAD SEDE".split(" "),
)

function minusculas(texto: string) {
  let nivel = 0
  let inicio = true
  return texto.replace(/[()]|[\p{L}]+/gu, (parte, posicion: number) => {
    if (parte === "(") nivel++
    if (parte === ")") nivel--
    if (parte === "(" || parte === ")") return parte
    const previo = texto.slice(0, posicion).trimEnd().at(-1)
    const primera = inicio || previo === "+" || previo === ":" || previo === "("
    inicio = false
    // Lo que la fuente ya escribe en minúsculas se respeta; las siglas, también.
    if (parte !== parte.toLocaleUpperCase("es") || siglas.has(parte) || /\d/.test(texto[posicion - 1] ?? "")) return parte
    const enMinuscula = parte.toLocaleLowerCase("es")
    if (nivel > 0 && deGrupo.has(parte)) return enMinuscula
    if (menores.has(parte) && !primera) return enMinuscula
    return parte[0] + enMinuscula.slice(1)
  })
}

const corregir = (original: string) =>
  erratas.reduce((t, [mal, bien]) => t.replaceAll(mal, bien), original).replace(/(\S)\(/g, "$1 (")

export function nombreGrado(original: string) {
  return minusculas(corregir(original)).replace(/ - Virtual$/, " (virtual)")
}

export function nombreCentro(original: string) {
  return minusculas(abreviaturas.reduce((t, [de, a]) => t.replace(de, a), corregir(original)))
}

// Texto para comparar y buscar: sin tildes (la ñ pasa a n) ni mayúsculas.
export function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
}

// Titulaciones que forman un doble grado: ["Derecho", "Economía"]. Los «+» de dentro de un
// paréntesis («1º-2º UJA + 3º-4º UGR») no separan titulaciones.
export function partesDe(original: string) {
  return corregir(original).split(/ \+ (?![^()]*\))/)
}
