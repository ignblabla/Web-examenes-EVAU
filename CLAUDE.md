# Selectividad resuelta

Web de exámenes oficiales de Selectividad de Andalucía (PAU, antes PEvAU; también llamada EBAU) resueltos paso a paso en texto. Dominio: https://selectividadresuelta.es

- **Asignaturas:** Matemáticas II, Matemáticas Aplicadas a las CCSS (slug `matematicas-aplicadas`, nombre en la web "Matemáticas CCSS"), Física, Inglés y Francés.
- **Años:** 2021-2026. Cada curso tiene junio (ordinaria), julio (extraordinaria) y reservas 1 a 4 (en Física de 2026 solo está la reserva 1).
- **Público:** estudiantes de 2.º de Bachillerato de Andalucía.
- **Autor:** Ignacio Blanquero Blanco, con página en `/sobre-el-autor/`.

## Reglas

- **Nunca inventar datos oficiales:** orientaciones, fechas, criterios de corrección, puntuaciones ni enunciados. Si falta la fuente, deja un `TODO` en el código o el contenido y avisa.
- **Idioma:** español de España, tono cercano y claro, sin relleno.
- **Tras cada cambio:** ejecuta `npm run build` y comprueba que no hay errores. `npm run seo` compila y además pasa `scripts/verificar-seo.mjs` sobre `dist/`.
- Astro 5 sobre Node 22. Astro 7 no funciona con esta versión de Node.

## Publicación diaria (desde el 4 de diciembre de 2026)

Todos los exámenes están resueltos, pero se publican dos al día a las 10:00 (Europe/Madrid), los dos en la misma ejecución (`"porDia": 2` en la cola desde el 4 de diciembre de 2026). Por año (2026 → 2021), dentro de cada año por convocatoria (junio, julio, reserva-1…4) y dentro de cada una por asignatura (Matemáticas II, CCSS, Física, Inglés, Francés).

- **`cola-publicacion.json`** es la fuente de verdad: cada examen con `estado` (`pendiente`, `publicado`, `no disponible`), `fechaPrevista` y `fechaPublicacion` (ISO con la hora de Madrid). `"pausada": true` detiene la publicación. Las fechas previstas se recalculan en cada publicación (o con `recalcular` tras cambiar `porDia`). Los `no disponible` (Física 2026, reservas 2-4) no gastan hueco.
- **`scripts/publicacion.mjs`** (`npm run cola -- <orden>`): `lista`, `hoy`, `proximos [n]`, `publicar [--forzar]`, `simular [--dias=3] [--fecha=AAAA-MM-DDTHH:MM]`, `recalcular`, `pausar`, `reanudar`, `generar` (no pisa una cola existente). Solo toca la cola y `publicacion.log`. Publica como mucho `porDia` al día (`--forzar` añade uno más) y nunca antes de las 10:00. Si un día falla, no recupera los atrasados.
- **`.github/workflows/publicacion-diaria.yml`**: lo lanza cada día a las 10:00 de Madrid un cron externo (cron-job.org) con `workflow_dispatch` y un token de grano fino (solo este repositorio, Actions: Read and write). Los cron de GitHub no son fiables (el 4 de diciembre de 2026 no se lanzó ninguno): solo quedan dos de respaldo, a las 09:19 y 11:23 UTC. Publica, ejecuta `npm run seo`, sube la cola y el registro a main con el bot y despliega. Los fallos se anotan en `publicacion.log`. Se puede lanzar a mano desde Actions (con `forzar`). Como el bot hace commits en main a diario, **hay que hacer `git pull` antes de trabajar**.
- **En el build**, `src/data/publicacion.ts` decide qué está publicado. Las páginas leen los exámenes con `examenesPublicados()` y `ejerciciosPublicados()`, nunca con `getCollection` directamente. La excepción son los `getStaticPaths` y la estructura de las páginas de año, curso, extraordinaria y años anteriores, que existen aunque no haya nada publicado; los exámenes sin publicar salen ahí sin enlace y con su fecha prevista.
- **Un borrador** genera en su ruta solo una redirección temporal a la asignatura (`src/data/borrador.ts`): meta refresh de 1 s, `noindex` y sin canonical. GitHub Pages no admite 302 de servidor. No entra en el sitemap (`astro.config.mjs`) y `verificar-seo.mjs` falla si alguna página lo enlaza.
- **Fechas**: el examen muestra "Publicado el…", con `datePublished` igual a la fecha de la cola. `dateModified` y `<lastmod>` toman la publicación o el último commit si es posterior (`fechasDe()` en `src/data/fechas.ts`). "Últimos exámenes publicados" (`src/components/UltimosPublicados.astro`) aparece en la portada, la asignatura, el año y el curso.

## Cómo se generan las páginas

Las páginas se generan de forma estática con Astro, MDX y KaTeX. Los datos están en `src/data/` y el contenido en dos colecciones (`src/content.config.ts`):

- `examenes`: `src/content/examenes/<asignatura>/<año>/<convocatoria>.mdx`. Contiene el enunciado completo y las soluciones dentro de `<Resuelto>`.
- `ejercicios`: `src/content/ejercicios/<asignatura>/<tema>/<año>/<convocatoria>.mdx`. Contiene la parte de cada examen que corresponde a un tema. Si los apartados de un tema no van seguidos en el examen, el tramo siguiente va en `<convocatoria>-2.mdx` con `parte: 2`.

| Página | Ruta | Archivo | Se genera a partir de |
|---|---|---|---|
| Home | `/` | `src/pages/index.astro` | `asignaturas` y la colección `examenes` |
| Asignatura | `/<asignatura>/` | `src/pages/[asignatura]/index.astro` | `asignaturas` en `src/data/asignaturas.ts` |
| Año | `/<asignatura>/<año>/` | `src/pages/[asignatura]/[anio]/index.astro` | Cada par asignatura y año con al menos un examen |
| Examen | `/<asignatura>/<año>/<junio\|julio\|reserva-n>/` | `src/pages/[asignatura]/[anio]/[examen].astro` | Cada entrada de `examenes` |
| Notas de corte | `/notas-de-corte/`, `/notas-de-corte/<universidad>/` y `/notas-de-corte/<grado>/` | `src/pages/notas-de-corte/` | `src/data/notas-de-corte.json` (ver "Notas de corte") |
| Calculadoras permitidas | `/calculadoras-permitidas-pau-andalucia/` | `src/pages/calculadoras-permitidas-pau-andalucia.astro` | `src/data/calculadoras.ts` (ver "Calculadoras permitidas") |

- **No hay páginas de tema** (se quitaron en diciembre de 2026 por contenido duplicado, para AdSense). Las antiguas `/<asignatura>/temas/<tema>/` y `/<asignatura>/temas/<tema>/<año>/` redirigen a `/<asignatura>/` y a `/<asignatura>/<año>/`: `redirects` en `astro.config.mjs`, generadas a partir de las carpetas de `src/content/ejercicios`. GitHub Pages no admite 301 de servidor: son páginas con meta refresh inmediato, canonical al destino y `noindex`, fuera del sitemap; `verificar-seo.mjs` las comprueba aparte. No volver a enlazar `/temas/`.
- **Filtro por temas en cada examen:** `<Resuelto>` deja los comentarios `<!--tema:slug-->` y `<!--/tema-->` alrededor de su parte; `src/components/EnunciadoTemas.astro` renderiza el enunciado y `marcarTemas()` (`src/lib/marcar-temas.ts`) los quita y pone `data-tema` en cada elemento de primer nivel (los rótulos de ejercicio y de bloque llevan todos los temas que contienen, separados por espacios) y una etiqueta `.tema-etiqueta` dentro del rótulo. No envuelve nada en elementos nuevos, porque el CSS del enunciado usa selectores `h2 + h3` o `> p`. En idiomas, el Writing tiene su filtro (`redaccion`). La barra (`FiltroTemas.astro`: botones con `aria-pressed`, "Todos" y varios temas a la vez) y el script en línea (`FiltroTemasScript.astro`, sin dependencias) reflejan el filtro en el hash `#tema=integrales` o `#tema=integrales,funciones`, que se aplica al cargar. Para enlazar un tema en un examen: `rutaFiltro()`; a la tarjeta de un tema en la asignatura: `anclaTema()` (`/<asignatura>/#tema-<slug>`).
- **Soluciones visibles:** siempre en el HTML y visibles sin JavaScript (`Solucion.astro` con `plegable`: caja con su botón, oculto hasta que carga el script). El botón global "Ocultar/Mostrar todas las soluciones" actúa también sobre los ejercicios filtrados y guarda la preferencia en `localStorage` (`selectividadresuelta:soluciones`); cada solución tiene su botón ("Ver solución", "Ver redacción"). Al imprimir salen todas las soluciones y se respeta el filtro.
- "Qué entra en este examen" y el resumen de cada año usan `src/data/ejercicios.ts`: los rótulos de cada archivo de tema ("Ejercicio 7", "Ejercicio 1 (opción B)", "Bloque C, apartado b2"…), sacados de los rótulos del examen completo. No van en el frontmatter para no tocar los MDX, cuyas fechas de git son las de revisión. Al añadir un examen, añade ahí sus ejercicios.
- Las páginas de año (`/<asignatura>/<año>/`) llevan un resumen del curso (`src/components/ResumenAnio.astro`): cómo era el examen, en qué ejercicio cayó cada tema (Matemáticas y Física) o los títulos de los textos de comprensión (idiomas, sacados del MDX). El formato de cada asignatura y año está en `src/data/formatos.ts`, sacado de las instrucciones oficiales; también lo usa `/examenes-<año>/`. Al añadir un curso nuevo, añade ahí su formato.
- Cada examen empieza, antes del enunciado, con "Qué entra en este examen" (`src/components/IndiceExamen.astro`): los ejercicios resueltos y su tema, y en idiomas el título del texto. Cada tema enlaza con `#tema=<slug>`, que activa el filtro. No se imprime.
- Redacciones modelo de Inglés y Francés: `<Redaccion titulo="Redacción modelo · C1" idioma="en">` al final del MDX del examen completo (no son un tema), con el texto en `<p>` y el comentario en español en `<p slot="comentario">`. El número de palabras lo cuenta el componente (`src/components/Redaccion.astro`) al compilar; debe cumplir el límite de ese curso (`src/data/formatos.ts`). En francés, espacio irrompible antes de `: ; ? !`. Hechas todas (2021-2026, los dos temas de cada examen). Al añadir un curso, añade las suyas.
- La página de cada asignatura termina con `src/components/ResumenAsignatura.astro`: cómo ha cambiado el examen (de `formatos.ts`) y, en Inglés y Francés, qué piden los temas de la redacción, qué asuntos se repiten y la lista de todos los temas. Los temas se sacan del MDX de cada examen con `temasRedaccion()` de `src/data/redacciones.ts`, y los recuentos se calculan en cada build.
- La sección 02 de la asignatura ("Los temas del examen") tiene una tarjeta por tema (`id="tema-<slug>"`) con `queCae` o `intro`, los últimos exámenes en que ha caído (enlazados con el filtro puesto) y en cuántos ha salido. El resumen de cada año y las orientaciones enlazan también con `rutaFiltro()`.
- En los temas, `queCae` (Matemáticas) o `intro` (Física e idiomas) es el texto de qué suele caer, en la tarjeta del tema de la asignatura. `espanol` acompaña al término del examen ("Reading (comprensión lectora)") y `corto` es el nombre abreviado para los title.
- Todas las asignaturas tienen temas, también Física y Francés. Física tiene 5: campo gravitatorio, campo eléctrico y magnético, ondas, óptica geométrica y física cuántica y nuclear. Francés tiene 2: compréhension y compétence linguistique. Los temas se definen en `src/data/asignaturas.ts`, con `termino` (el nombre que usa el examen) e `intro` (el texto de la página).
- Las convocatorias y los cursos están en `src/data/examenes.ts`. `prueba(anio)` devuelve "PEvAU" hasta 2024 y "PAU" desde 2025. Las rutas se construyen con `rutaAnio`, `rutaExamen` y `rutaFiltro`.
- **Convocatoria extraordinaria desde 2027:** en 2027 cae en parte en junio (29 y 30 de junio y 1 de julio). Al añadir los exámenes de 2027 y siguientes, la URL sigue siendo `/[asignatura]/[año]/julio/`, pero el texto visible dice "convocatoria extraordinaria" (no "julio"). Los exámenes de 2021-2026, incluidos sus title, siguen con "julio". Todavía no está aplicado.
- El calendario de la PAU (fechas y horario) está en `src/data/calendario.ts` y lo usa `/fechas-pau-andalucia/` (URL sin año). Cada curso se actualiza solo ese archivo; `pendienteBoja` se pone a `false`, y se rellena `boja`, cuando se publique en el BOJA (el de 2027 ya está: n.º 221, de 16 de noviembre de 2026).
- Las cabeceras oficiales de cada examen están en `src/data/cabeceras.ts`. Las figuras SVG están en `src/components/figuras/`.

## Notas de corte

Notas de corte (cupo general) de las 9 universidades públicas andaluzas desde 2010/2011. Fuente única: el buscador de años anteriores del Distrito Único Andaluz. El curso 2026/2027 se identifica como 2026.

- **Datos:** `npm run notas:actualizar` (`scripts/notas-de-corte.mjs`) descarga un CSV por año, los guarda sin tocar en `datos/notas-de-corte/` y genera `src/data/notas-de-corte.json`. El build no usa la red. Si algo no cumple `datos/notas-de-corte/controles.json`, enseña la diferencia, falla y no escribe nada: no cambies un control sin haber comprobado el dato en la fuente. `-- --sin-red` regenera el JSON con los CSV guardados.
- **Cada año, cuando salga la última lista de admitidos (noviembre):** 1) añade el año a `registrosPorAnio` en `controles.json` con el valor `0`; 2) ejecuta `npm run notas:actualizar`: fallará y dirá cuántos registros y códigos distintos hay; 3) contrasta el recuento y algunas notas con el buscador oficial y anota los valores reales; 4) repite el comando y ejecuta `npm run seo`. Páginas, textos, title y `<lastmod>` (la fecha de extracción) se actualizan solos.
- **Nunca se rellena un año sin dato** (se ve «—») ni se unen códigos distintos (`PETICION`). «N.P.» es un 5,000 para Bachillerato y ciclo preferente, y la cifra publicada solo vale para el ciclo no preferente. Los demás cupos no se publican.
- **Páginas de grado:** solo las de `src/data/notas-corte-grados.ts` (grados en 5 o más universidades), con su tabla de equivalencias de nombres, revisada a mano. El build falla si una variante ya no existe y avisa si otro grado llega a 5 universidades. Cálculos en `src/data/notas-corte.ts` y nombres en `src/data/notas-corte-nombres.ts`.
- **Buscador:** `src/components/notas/BuscadorNotas.astro`. Pide `/notas-de-corte/datos.json` (máximo 60 KB con gzip) al primer uso y guarda los filtros en la URL. Su script no debe importar `notas-corte.ts`, que arrastra todos los datos.
- Está en el menú de escritorio y en el móvil (`SiteHeader.astro`), en el pie y en la portada. Con ocho enlaces el menú de escritorio está lleno: entre 1081 y 1279 px de pantalla va apretado, porque la clase `container` de Tailwind se queda en 1024 px, y un noveno no cabe.

## Calculadoras permitidas

`/calculadoras-permitidas-pau-andalucia/` (URL sin año). Datos, modelos y fuentes en `src/data/calculadoras.ts`; textos en la página. La enlazan el pie, la portada, las fechas, las orientaciones de Matemáticas II, CCSS y Física y el menú móvil (en el de escritorio no cabe: `soloMovil` en `SiteHeader.astro`).

- **La Junta no publica una lista de modelos:** nunca presentes uno como autorizado. Cada modelo necesita una fuente del fabricante que se pueda abrir; si no la hay, no entra (máximo 20). `verificar-seo.mjs` lo comprueba.
- **Revisa cada curso** (y cambia `actualizado`, que es también el `<lastmod>`): 1) el documento de material permitido del curso; 2) la nota informativa sobre calculadoras; 3) el extracto de normativa del BOJA, apartado 7.4 (suele salir en diciembre); 4) las orientaciones de las 9 asignaturas con calculadora y de Biología; 5) las fuentes de los modelos.
- **Revísala también, aunque no cambie el curso,** cuando el BOJA publique el extracto de normativa de la PAU 2026-2027 (`pendienteNormativa: false`), si cambia la nota informativa o si se resuelve la impugnación anunciada por la FESPM. La nota excluye las que resuelven ecuaciones y los demás documentos no lo mencionan: de eso dependen el consejo inicial, la columna «Resuelve ecuaciones» y las sanciones.

## SEO: dónde se define cada cosa

`src/layouts/Base.astro` recibe `title`, `description`, `jsonLd`, `image`, `type`, `modified` y `noindex`. Con ellos pinta el `<title>`, la meta description, el canonical, Open Graph, Twitter y el `<script type="application/ld+json">`. Cada página calcula esos valores en su frontmatter. Si una propuesta supera 60 caracteres en el title o 160 en la description, se usa la siguiente opción más corta.

| Página | `<title>` y description | H1 | JSON-LD |
|---|---|---|---|
| Home | Texto fijo en las props de `<Base>` | Texto fijo | `Organization` y `WebSite` |
| Asignatura | Calculados en el frontmatter (`opciones` y `descripciones`) | `asignatura.titulo` y el rango de años | `Organization`, `CollectionPage` y `BreadcrumbList` |
| Año | Calculados en el frontmatter | "{Asignatura}, {año}. Todos los exámenes resueltos." | Lo mismo, con un `ItemList` de las convocatorias |
| Examen | Calculados en el frontmatter. La description (máx. 155) se puede fijar con `descripcion` en el MDX y si no se completa con `asignatura.soluciones` | "{Asignatura}, {convocatoria} de {año}. Examen de Selectividad resuelto." | `Organization`, `Person`, `Article` y `LearningResource`, y `BreadcrumbList` |

- Los nodos compartidos (`editor`, `persona`, `migas`) y los datos del sitio están en `src/data/sitio.ts`.
- Las páginas legales usan `src/layouts/Legal.astro`. `/sobre-el-autor/` y `/contacto/` definen su SEO en su propio archivo.
- `datePublished` sale de la cola de publicación y `dateModified`, de la cola o del historial de git de los MDX, con `fechasDe(ruta)` en `src/data/fechas.ts`. El `<lastmod>` del sitemap usa la misma función, así que no se pueden desincronizar.
- Las imágenes para compartir son `public/og/<asignatura>.png` y se generan con `scripts/generar-imagenes.mjs`.

## Sitemap y rastreo

- Lo genera `@astrojs/sitemap` en `astro.config.mjs` y publica `/sitemap-index.xml`.
- El filtro excluye las asignaturas con `indexable: false`, que además llevan `noindex` (ahora mismo todas son indexables), y las páginas legales de `src/data/sin-sitemap.mjs` (aviso legal, cookies, privacidad y contacto), que siguen siendo indexables. `serialize` deja solo `loc` y `lastmod`.
- Las páginas de listado sin ningún examen publicado (`/<asignatura>/<año>/`, `/examenes-<año>/` y `/examenes-anteriores/`) llevan `noindex` y quedan fuera del sitemap hasta que se publica su primer examen: `listadoVacio()` en `src/data/sin-contenido.mjs`, que usan `astro.config.mjs` y las tres páginas.
- Las fechas de git necesitan el historial completo: el checkout de `.github/workflows/deploy.yml` lleva `fetch-depth: 0`, y si el repositorio es un clon superficial el build falla a propósito (`fechas.ts`).
- `serialize` añade `<lastmod>` con `fechaSitemap()` de `src/data/fechas.ts`, la misma fecha que se ve en la página. Desde git (`fechasDe()`): exámenes y páginas de año (`/<asignatura>/<año>/` y `/examenes-<año>/`, con "Actualizado el…"), que toman la fecha más reciente de sus archivos. Fechas fijas anotadas a mano: orientaciones (`revisado`), calendario (`actualizado`), calculadoras (`actualizado`) y la página de PAU/PEvAU (`fechasNombres` en `src/data/examenes.ts`).
- `public/robots.txt` permite los buscadores y, de forma explícita, los buscadores con IA (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot…), bloquea los bots de entrenamiento de IA (GPTBot, ClaudeBot, Google-Extended…) y apunta al sitemap.
- `/llms.txt` lo genera `src/pages/llms.txt.ts` en cada build a partir de los datos (asignaturas, años, nombres de los temas, orientaciones).
- `persona()` en `src/data/sitio.ts` lleva los títulos del autor (`hasCredential`, solo los que ha dado él) y su LinkedIn (`sameAs`, `autor.linkedin`).
- La fuente de los enunciados (`fuenteExamenes` en `src/data/sitio.ts`, la página de exámenes anteriores del Distrito Único Andaluz) se enlaza en la firma de cada examen, en su JSON-LD (`isBasedOn`) y en "Sobre el autor".
- `trailingSlash: 'always'`: todas las URL internas terminan en `/`.
