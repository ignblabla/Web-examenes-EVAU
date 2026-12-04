// Página que se genera en la ruta de un examen que aún no está publicado (un borrador de la
// cola de publicación): redirige a la página de la asignatura.
//
// GitHub Pages no permite redirecciones 302 de servidor. Google trata un meta refresh inmediato
// como una redirección permanente y uno con espera como temporal, así que se usa una espera de
// 1 segundo, sin canonical y con noindex. No lleva nada del examen. Cuando el examen se publica,
// esta página desaparece y la ruta vuelve a servir el examen.
import { buscarAsignatura } from "./asignaturas"
import { fechaLarga } from "./fechas"
import { entradas, horaPublicacion, nuevosCadaDia, porDia } from "./publicacion"

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")

export function paginaBorrador(slug: string, id: string) {
  const asignatura = buscarAsignatura(slug)
  const destino = `/${slug}/`
  const prevista = entradas.find((e) => `${e.asignatura}/${e.anio}/${e.convocatoria}` === id)?.fechaPrevista
  const cuando = prevista ? ` Está previsto publicarlo el ${fechaLarga(prevista)} a las ${horaPublicacion}.` : ""
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Examen aún no publicado · Selectividad resuelta</title>
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="1;url=${destino}">
</head>
<body>
<p>Este examen de ${escapar(asignatura.nombre)} todavía no está publicado: cada día a las ${horaPublicacion} se ${porDia === 1 ? "publica" : "publican"} ${nuevosCadaDia}.${cuando}</p>
<p><a href="${destino}">Ver los exámenes de ${escapar(asignatura.nombre)}</a></p>
</body>
</html>
`
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } })
}
