# Evaluación heurística de usabilidad (objetivo 5)

**Método:** inspección del sistema contra los 10 principios de usabilidad de Nielsen (1994), realizada por el equipo.
Cada hallazgo se califica con la escala de severidad de Nielsen:

- 0 = no es un problema;
- 1 = cosmético;
- 2 = menor;
- 3 = mayor;
- 4 = catastrófico.

**Alcance:** se recorrieron las pantallas con un usuario productor de prueba:

- Inicio, Metodología, Blog y fichas;
- Nuevo diagnóstico, con una foto real y el resultado «revisar»;
- Historial y notificaciones;
- Encuesta;
- página 404, inicio de sesión y registro con datos inválidos.

Las pantallas del especialista y del administrador (Validación, Tablero y panel) se revisaron en las pruebas CP06–CP10.

**Anchos revisados:** 360, 768 y 1280 px.
**Fecha:** 30/11/2026, sistema en `main` con MobileNetV2 v1.

**Por qué este método:** complementa la encuesta SUS. No requiere participantes externos y encuentra problemas de diseño antes de que los usuarios los sufran. El proyecto no pudo aplicar la SUS a técnicos y productores de la cooperativa, así que la evaluación heurística es la evidencia principal de usabilidad. La SUS se aplica a estudiantes y docentes que prueban el sistema por el enlace público (página `/encuesta`).

## Resultados por principio

| N.º | Principio | Evidencia en el sistema | Hallazgo | Severidad |
|---|---|---|---|---|
| H1 | Visibilidad del estado del sistema | Mensaje «Analizando el fruto…» mientras el modelo responde; tiempo de respuesta visible (0,4 s); confirmación «Captura N.º … guardada»; campana con el número de avisos sin leer; el clima indica si está al día. | Sin problemas. | 0 |
| H2 | Coincidencia entre el sistema y el mundo real | Semáforo verde, ámbar y rojo; resultados en lenguaje del productor (sano, revisar, antracnosis); «qué hacer» y productos según el resultado. | El productor ve términos técnicos: «Grad-CAM», «MobileNetV2 · v1-aumento» y «recall» en la elección del modelo. **Corregido (30/11/2026):** «Zona que miró el modelo»; la versión solo la ven el especialista y el administrador; los modelos se describen sin «recall». | 2 → corregido |
| H2 | (mismo principio) | Texto de cada resultado tomado de la Metodología. | En el resultado «revisar», «Qué se observa» dice «No es una clase…», una frase pensada para la Metodología y no para el productor. **Corregido:** en «revisar» solo queda el aviso de que el modelo no está seguro y «Qué hacer». | 1 → corregido |
| H3 | Control y libertad del usuario | «Quitar foto» antes de analizar; «Limpiar» en los filtros; marcar avisos como leídos; las eliminaciones del panel piden confirmación; una validación equivocada se corrige con otra nueva. | El productor no podía borrar una captura que tomó por error. **Corregido (30/11/2026):** el autor puede eliminar su captura desde el Historial mientras no esté validada; el administrador, cualquiera. | 2 → corregido |
| H4 | Consistencia y estándares | Mismo sistema de diseño en todo el sitio (diseño atómico), mismos colores del semáforo en el resultado, el historial y el tablero; textos en español. | Los filtros de fecha del historial usan el formato del navegador: en un navegador en inglés aparece mm/dd/aaaa. **Corregido:** periodos rápidos («Últimos 7 días», «Este mes», «Últimos 3 meses») y, bajo cada fecha, el día escrito en español. | 1 → corregido |
| H5 | Prevención de errores | Solo acepta JPG o PNG de hasta 8 MB; reduce la foto y quita los metadatos; valida los rangos de altitud, temperatura, humedad y lluvia; las validaciones no se pueden editar; la base de datos repite las reglas. | El sistema no detecta si la foto tiene varios frutos o si no es un fruto de café: siempre da un resultado. Lo mitigan la guía de captura («un solo fruto», «fondo uniforme») y el estado «revisar». | 3 |
| H6 | Reconocer antes que recordar | Cada usuario ve solo las pestañas de su perfil; la guía de captura está junto a la cámara; el resultado repite el criterio visual y la acción. | Sin problemas. | 0 |
| H7 | Flexibilidad y eficiencia de uso | Cámara o archivo; uno o ambos modelos («Comparar ambos»); condiciones del lugar opcionales que se conservan entre fotos; filtros y exportación a CSV; enlace directo desde el aviso al caso. | No funciona sin conexión a internet (la versión instalable o sin conexión queda como trabajo futuro). | 2 |
| H8 | Diseño estético y minimalista | Una sola acción principal por pantalla («Analizar fruto»); los datos opcionales están marcados como opcionales. | En el teléfono, la página del resultado es larga (resultado, Grad-CAM, productos y fichas): las recomendaciones quedan abajo. **Corregido:** «Qué hacer» va antes de las imágenes, y los productos y las fichas son secciones plegables. | 1 → corregido |
| H9 | Ayudar a reconocer, diagnosticar y recuperarse de errores | Mensajes en español junto a cada campo («Mínimo 8 caracteres», «Correo inválido»); «Correo o contraseña incorrectos» sin revelar si la cuenta existe; aviso claro si el modelo no está disponible; página 404 con «Volver al inicio». | Sin problemas. | 0 |
| H10 | Ayuda y documentación | Ficha «Cómo tomar la foto de un fruto para el diagnóstico»; textos de ayuda en los formularios; fichas de manejo por resultado. | No hay una página central de ayuda o preguntas frecuentes. **Corregido:** página «Ayuda y preguntas frecuentes» (`/ayuda`), enlazada desde el pie de página y el resultado del diagnóstico. | 1 → corregido |

## Resumen

- **Principios sin problemas:** 3 de 10 (H1, H6 y H9).
- **Hallazgos:** 8 en total; 6 corregidos (H2 ×2, H3, H4, H8 y H10), 2 aceptados como limitación (H5 y H7). Ninguno es catastrófico (severidad 4), y ninguno impide completar las tareas principales: analizar un fruto, ver el historial y validar un caso.
  - **1 mayor (severidad 3):** la foto no se verifica antes de analizarla (H5).
  - **3 menores (severidad 2):** términos técnicos (H2), el productor no podía borrar una captura (H3) y no funciona sin conexión (H7).
  - **4 cosméticos (severidad 1):** texto de «revisar» (H2), formato de fechas (H4), página de resultado larga (H8) y falta de ayuda central (H10).

## Decisiones del equipo sobre los hallazgos

| Hallazgo | Decisión |
|---|---|
| H3 · borrar una captura tomada por error | **Corregido.** El autor elimina su captura desde el Historial (con confirmación) mientras no esté validada. Una vez validada ya no puede, para no perder el conocimiento del especialista. El administrador puede eliminar cualquiera. Se borran la foto, los diagnósticos y los avisos. |
| H5 · verificar que la foto sea de un solo fruto | **Se acepta como criterio de quien toma la foto.** La guía de captura lo indica («un solo fruto», «fondo uniforme») y el estado «revisar» recoge los casos dudosos. Queda como limitación. |
| H7 · uso sin conexión | **Fuera del alcance.** El modelo se ejecuta en el servidor del equipo, así que el diagnóstico necesita internet. Una versión sin conexión (por ejemplo, con TensorFlow Lite en el teléfono) queda como trabajo futuro. |
| H2, H4, H8 y H10 · cosméticos y de presentación | **Corregidos en el rediseño de la interfaz (30/11/2026)**, sin cambiar la lógica: lenguaje del productor en el resultado, periodos rápidos y fechas en español, resultado más corto con secciones plegables y página de ayuda. |

## Referencia

Nielsen, J. (1994). *Usability engineering*. Morgan Kaufmann.
