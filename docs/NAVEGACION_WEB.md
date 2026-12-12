# Navegación web

Actualizado: 9/12/2026.

## Ser0 Space en el menú lateral

Por solicitud del usuario se retiró de BarraSuperior el botón Apps que desplegaba
Inicio, mapa y WhatsApp. El acceso a /map-list pasa al grupo **Ser0 Space**, opción
**Mapa de plazas**, con icono de mapa. También aparece en el buscador de pantallas,
que recibe las mismas opciones que el menú lateral, y en el panel móvil del menú.

Armazon agrega este grupo junto a los accesos comunes. Conserva el alcance anterior
(el acceso Apps era general para usuarios autenticados) y filtra entradas heredadas
con ruta map-list o /map-list para no mostrar duplicados. No se modificaron rutas,
consultas de plazas, permisos, datos ni la pantalla de mapas.

Implementación en src/components/armazon/Armazon.jsx y BarraSuperior.jsx.
ESLint del alcance, transformación JSX de ambos archivos con esbuild y git diff --check
aprobados. Se intentó build candidato sin minificación con heap limitado a1024MiB para
contener el consumo tras el cierre anterior por memoria: Vite alcanzó ese límite de heap
durante transformación y no terminó. No se aumentó memoria ni se repitió el build completo.
No se declara build global aprobado; pendiente del usuario al disponer de memoria.
Sin despliegue ni aceptación visual del usuario.


## Revisión del pull — 11/12/2026

Merge41bf877 conserva las rutas móviles/web locales y los cambios de navegación al integrar
origin/master89a4b86: campana presente y Apps retirado del topbar. Las rutas nuevas de Operación
se conservaron. Transformación JSX de App/BarraSuperior y del resto de archivos entrantes,
imports relativos y ESLint de BarraSuperior aprobados. No acredita build global, revisión
visual o preparación SQL de los módulos del otro desarrollador. No se modificó código fuente.
