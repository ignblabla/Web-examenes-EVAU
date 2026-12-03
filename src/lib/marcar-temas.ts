// Marca cada ejercicio del examen completo con su tema, para el filtro por temas de la página.
//
// Recibe el HTML del enunciado ya renderizado. Cada <Resuelto> deja dos comentarios alrededor
// de su parte (<!--tema:integrales--> … <!--/tema-->); aquí se quitan y cada elemento de primer
// nivel recibe un atributo:
// - data-tema="integrales": los elementos de esa parte.
// - En el rótulo de un ejercicio (EJERCICIO 3, Responda a1 o a2), en el de un bloque (BLOQUE A,
//   PARTE OPTATIVA) y en el texto suelto que va con ellos: todos los temas que contienen, separados
//   por espacios ("optica-geometrica ondas").
// - data-sin-tema: lo que no pertenece a ningún tema (en los idiomas, el Writing si no tiene
//   filtro propio). Se oculta en cuanto hay un filtro activo.
// Lo que va antes del primer rótulo (las instrucciones del examen) no lleva nada y siempre se ve.
//
// No se envuelve nada en elementos nuevos: los estilos del enunciado dependen de selectores como
// "h2 + h3" o "> p" que dejarían de funcionar. La etiqueta visible del tema se añade dentro del
// propio rótulo.
import type { Element, ElementContent, Root, RootContent } from "hast"
import { fromHtml } from "hast-util-from-html"
import { toHtml } from "hast-util-to-html"

interface Opciones {
  // Nombre visible de cada tema, por slug.
  nombres: Record<string, string>
  // Filtro para los bloques sin tema (el Writing de los idiomas): slug y nombre.
  libre?: { slug: string; nombre: string }
}

interface Item {
  el: Element
  tema?: string
  // Índice de la parte (cada <Resuelto>), para saber dónde empieza cada una.
  parte?: number
  nivel?: 2 | 3
}

interface Grupo {
  cabecera: Item
  items: Item[]
  temas: Set<string>
}

interface Seccion extends Grupo {
  grupos: Grupo[]
  // Lo que va en el bloque fuera de sus ejercicios.
  sueltos: Item[]
}

const clases = (el: Element) => {
  const c = el.properties?.className
  return Array.isArray(c) ? c.map(String) : typeof c === "string" ? c.split(/\s+/) : []
}

// El rótulo oficial (h2 o h3 con la clase official-block) del elemento o de su interior.
function rotulo(el: Element): Element | undefined {
  if ((el.tagName === "h2" || el.tagName === "h3") && clases(el).includes("official-block")) return el
  for (const hijo of el.children) {
    if (hijo.type !== "element") continue
    const r = rotulo(hijo)
    if (r) return r
  }
  return undefined
}

function rotulos(el: Element, lista: Element[] = []): Element[] {
  if ((el.tagName === "h2" || el.tagName === "h3") && clases(el).includes("official-block")) lista.push(el)
  else for (const hijo of el.children) if (hijo.type === "element") rotulos(hijo, lista)
  return lista
}

const etiqueta = (nombre: string): ElementContent[] => [
  { type: "text", value: " " },
  {
    type: "element",
    tagName: "span",
    properties: { className: ["tema-etiqueta"], lang: "es" },
    children: [
      {
        type: "element",
        tagName: "span",
        properties: { className: ["visualmente-oculto"] },
        children: [{ type: "text", value: "Tema: " }],
      },
      { type: "text", value: nombre },
    ],
  },
]

export function marcarTemas(html: string, { nombres, libre }: Opciones) {
  const arbol: Root = fromHtml(html, { fragment: true })

  // 1. Elementos de primer nivel, con la parte a la que pertenecen y su nivel si son un rótulo.
  const items: Item[] = []
  const hijos: RootContent[] = []
  let tema: string | undefined
  let parte = 0
  for (const nodo of arbol.children) {
    if (nodo.type === "comment") {
      const inicio = nodo.value.match(/^tema:([a-z0-9-]+)$/)
      if (inicio) {
        tema = inicio[1]
        parte++
        continue
      }
      if (nodo.value === "/tema") {
        tema = undefined
        continue
      }
    }
    hijos.push(nodo)
    if (nodo.type !== "element") continue
    if (tema) {
      items.push({ el: nodo, tema, parte })
    } else {
      const r = rotulo(nodo)
      items.push({ el: nodo, nivel: r ? (r.tagName === "h2" ? 2 : 3) : undefined })
    }
  }
  arbol.children = hijos

  // 2. Bloques (rótulos h2) y ejercicios (rótulos h3) con lo que contienen.
  const secciones: Seccion[] = []
  let seccion: Seccion | undefined
  let grupo: Grupo | undefined
  for (const item of items) {
    if (item.nivel === 2) {
      seccion = { cabecera: item, items: [], temas: new Set(), grupos: [], sueltos: [] }
      secciones.push(seccion)
      grupo = undefined
    } else if (item.nivel === 3) {
      grupo = { cabecera: item, items: [], temas: new Set() }
      seccion?.grupos.push(grupo)
      seccion?.items.push(item)
    } else if (grupo || seccion) {
      grupo?.items.push(item)
      seccion?.items.push(item)
      if (!grupo) seccion!.sueltos.push(item)
      if (item.tema) {
        grupo?.temas.add(item.tema)
        seccion?.temas.add(item.tema)
      }
    }
  }

  // Un bloque sin nada dentro (PARTE OPTATIVA, seguido de sus bloques con optatividad) toma los
  // temas de los bloques que le siguen, hasta el siguiente bloque vacío. Un bloque con contenido
  // pero sin temas es el Writing: toma el filtro libre si lo hay.
  secciones.forEach((s, i) => {
    if (s.items.length === 0) {
      for (const otra of secciones.slice(i + 1)) {
        if (otra.items.length === 0) break
        for (const t of otra.temas.size ? otra.temas : libre ? [libre.slug] : []) s.temas.add(t)
      }
    } else if (s.temas.size === 0 && libre) {
      s.temas.add(libre.slug)
    }
  })

  // 3. Atributos.
  const marcar = (el: Element, temas: Iterable<string>) => {
    const lista = [...temas]
    if (lista.length) el.properties.dataTema = lista.join(" ")
    else el.properties.dataSinTema = ""
  }
  for (const s of secciones) {
    marcar(s.cabecera.el, s.temas)
    for (const item of s.sueltos) if (!item.tema) marcar(item.el, s.temas)
    for (const g of s.grupos) {
      marcar(g.cabecera.el, g.temas)
      for (const item of g.items) if (!item.tema) marcar(item.el, g.temas)
    }
  }
  // Ejercicios fuera de cualquier bloque (un h3 antes del primer h2).
  const enSeccion = new Set(secciones.flatMap((s) => [s.cabecera, ...s.items]))
  let suelto: Grupo | undefined
  for (const item of items) {
    if (enSeccion.has(item)) continue
    if (item.nivel === 3) {
      suelto = { cabecera: item, items: [], temas: new Set() }
      const siguientes = items.slice(items.indexOf(item) + 1)
      for (const otro of siguientes) {
        if (otro.nivel || enSeccion.has(otro)) break
        suelto.items.push(otro)
        if (otro.tema) suelto.temas.add(otro.tema)
      }
      marcar(item.el, suelto.temas)
      for (const otro of suelto.items) if (!otro.tema) marcar(otro.el, suelto.temas)
    }
  }
  for (const item of items) if (item.tema) item.el.properties.dataTema = item.tema

  // 4. Etiquetas visibles del tema, dentro de los rótulos: en los rótulos que hay dentro de cada
  // parte y, si la parte no empieza por uno, en el rótulo del ejercicio o del bloque que la
  // contiene. Sin repetir el mismo tema en un rótulo.
  const puestas = new Map<Element, Set<string>>()
  const poner = (r: Element | undefined, slug: string) => {
    if (!r || !nombres[slug]) return
    const ya = puestas.get(r) ?? new Set()
    if (ya.has(slug)) return
    ya.add(slug)
    puestas.set(r, ya)
    r.children.push(...etiqueta(nombres[slug]))
  }
  const contenedor = (item: Item) => {
    for (const s of secciones) {
      for (const g of s.grupos) if (g.items.includes(item)) return g.cabecera.el
      if (s.items.includes(item)) return s.cabecera.el
    }
    return undefined
  }
  items.forEach((item, i) => {
    if (!item.tema) return
    const primero = items[i - 1]?.parte !== item.parte
    const dentro = rotulos(item.el)
    if (primero && !rotulo(item.el)) {
      const c = contenedor(item)
      if (c) poner(rotulo(c), item.tema)
    }
    for (const r of dentro) poner(r, item.tema)
  })
  if (libre) for (const s of secciones) if (s.temas.size === 1 && s.temas.has(libre.slug) && s.items.length) poner(rotulo(s.cabecera.el), libre.slug)

  return toHtml(arbol)
}

// Temas del examen en el orden en que aparecen, a partir del MDX (<Resuelto tema="…" />).
export function temasEnOrden(cuerpo: string) {
  return [...new Set([...cuerpo.matchAll(/<Resuelto\s+tema="([a-z0-9-]+)"/g)].map((m) => m[1]))]
}
