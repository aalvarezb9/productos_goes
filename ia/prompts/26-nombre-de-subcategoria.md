# 26 · ¿La subcategoría no tiene nombre?

## Prompt del autor

> La subcategoría no tiene name/label?

## Propuesta de la IA

Explicación, sin cambios de código:

- No tiene. El modelo del enunciado (sección 5) muestra la Categoría como "code (nombre)" y la SubCategoría solo como "code" más su categoría; por eso solo `categories` tiene una columna `name`. El CSV no trae nombres para ninguna de las dos, así que `categories.name` es siempre `null` y las subcategorías solo tienen su código.
- Consecuencia: las listas del formulario solo pueden mostrar el código.
- Opciones planteadas: (1) dejarlo así, que es lo que respaldan el PDF y el CSV (recomendada); (2) añadir un `name` nullable a `subcategories` con una migración nueva, que quedaría siempre en `null` mientras no haya datos; (3) derivar una etiqueta en el Front, que sería inventar un formato que el enunciado no pide.
- Se advirtió también que `categories.name` es de dudosa utilidad hoy y que podría quitarse en una migración posterior.

## Refutación o ajuste del autor

Pendiente.
