import fs from 'node:fs'
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeFormulasHtml from './src/plugins/rehype-formulas-html.mjs'
import { asignaturas } from './src/data/asignaturas.ts'
import { fechaSitemap } from './src/data/fechas.ts'
// Páginas legales: indexables, pero fuera del sitemap porque no deben posicionar.
import { sinSitemap } from './src/data/sin-sitemap.mjs'
// Listados de año sin ningún examen publicado: noindex y fuera del sitemap.
import { listadoVacio } from './src/data/sin-contenido.mjs'

// Las asignaturas sin resolver llevan noindex y no entran en el sitemap.
const ocultas = [
  ...asignaturas.filter((a) => !a.indexable).map((a) => `/${a.slug}/`),
]

// Antiguas páginas de tema, eliminadas: /<asignatura>/temas/<tema>/ va a la página de la
// asignatura y /<asignatura>/temas/<tema>/<año>/, a la de ese año de la asignatura. Salen de las
// carpetas de src/content/ejercicios, las mismas que generaban esas páginas. GitHub Pages no
// permite redirecciones 301 de servidor: Astro escribe en cada ruta antigua una página con
// meta refresh inmediato, canonical al destino y noindex, que Google trata como una redirección
// permanente. No entran en el sitemap.
const carpetas = (ruta) =>
  fs.readdirSync(ruta, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
const redirecciones = {}
for (const asignatura of carpetas('src/content/ejercicios')) {
  for (const tema of carpetas(`src/content/ejercicios/${asignatura}`)) {
    redirecciones[`/${asignatura}/temas/${tema}/`] = `/${asignatura}/`
    for (const anio of carpetas(`src/content/ejercicios/${asignatura}/${tema}`))
      redirecciones[`/${asignatura}/temas/${tema}/${anio}/`] = `/${asignatura}/${anio}/`
  }
}

// Exámenes aún sin publicar (cola de publicación diaria, scripts/publicacion.mjs): su ruta solo
// genera una redirección temporal (src/data/borrador.ts) y no entran en el sitemap.
const borradores = new Set(
  JSON.parse(fs.readFileSync('cola-publicacion.json', 'utf8'))
    .examenes.filter((e) => e.estado === 'pendiente')
    .map((e) => `/${e.asignatura}/${e.anio}/${e.convocatoria}/`),
)

// https://astro.build/config
export default defineConfig({
  // Dominio definitivo de la web: se usa en las URL canónicas y en el sitemap.
  site: 'https://selectividadresuelta.es',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  redirects: redirecciones,
  integrations: [
    // Los rehypePlugins de mdx() sustituyen a los de markdown, así que KaTeX se repite aquí; después,
    // cada fórmula se guarda como una cadena de HTML (ver el plugin).
    mdx({ rehypePlugins: [rehypeKatex, rehypeFormulasHtml] }),
    sitemap({
      filter: (page) => {
        const ruta = new URL(page).pathname
        return (
          !sinSitemap.includes(ruta) &&
          !ocultas.some((o) => ruta.startsWith(o)) &&
          !(ruta in redirecciones) &&
          !borradores.has(ruta) &&
          !listadoVacio(ruta)
        )
      },
      // Solo loc y lastmod. lastmod es la fecha que se ve en la página (git o anotada a mano);
      // si no hay fecha real, no se pone.
      serialize: (item) => {
        const lastmod = fechaSitemap(new URL(item.url).pathname)
        return lastmod ? { url: item.url, lastmod } : { url: item.url }
      },
    }),
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
  vite: {
    plugins: [tailwindcss()],
  },
})
