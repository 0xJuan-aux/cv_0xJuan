# cv_0xJuan

Repositorio fuente del Site profesional de Curriculum Vitae.

## Arquitectura
- `index.html`: estructura del Site.
- `css/cv.css`: estilos, temas oscuro/claro, animaciones, adaptación móvil e impresión a PDF.
- `js/app.js`: carga de `data/cv.json`, animaciones e interacción.
- `data/cv.json`: fuente principal de datos del CV.
- `assets/projects/`: imágenes SVG de los proyectos.

## Regla principal
El contenido profesional debe mantenerse en `data/cv.json`. El Site consume esos datos para construir las secciones del CV.

## Flujo
CV / LinkedIn / proyectos -> data/cv.json -> Site HTML5/CSS/JS -> publicación.
