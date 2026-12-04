# 37 · Especificaciones del Front (F0)

## Prompt del autor

> Apruebo

(Aprobó el commit del plan del Front y los siete puntos propuestos por defecto. La IA anunció que, con la aprobación, empezaba la tarea F0: las especificaciones del Front.)

## Propuesta de la IA

Carpeta `specs/front/` con un archivo por historia más uno de requisitos transversales, en formato Dado / Cuando / Entonces, a partir de los criterios que el PDF y las especificaciones del backend dejaron marcados como "solo de Front":

- `transversales.md`: **T1** indicador de carga en toda petición, **T2** ocultar lo que no se puede hacer y **T3** todo error o mensaje en un toast, con los tres requisitos que pidió el autor desglosados en criterios comprobables.
- `HU-03-sesion.md` (login, sesión en `localStorage`, cierre de sesión, token rechazado, `localStorage` que lanza y desajuste de hidratación), `HU-02-gestion-de-productos.md` (tabla, detalle, formulario, duplicados con el `Set`, auditoría prellenada, confirmaciones y eliminar), `HU-04-consulta-manager.md` y `HU-E3-seleccion-dependiente.md` (incluido el descarte de respuestas tardías y la caché por categoría).
- `README.md`: convenciones, rutas, índice, los **textos fijos de la interfaz** (para que las pruebas y la pantalla coincidan) y las desviaciones respecto al PDF.

Desviaciones respecto al PDF, documentadas: al eliminar el token va en `Authorization` (es un `GET`, sin body) y la tabla muestra los códigos de categoría y subcategoría (no tienen nombre).

**Incoherencia encontrada y corregida por la IA al releer.** En HU-04.3 había escrito que el manager no ve la columna "Acciones", pero el manager sí tiene el permiso `view`, así que "Ver" es una acción suya y la columna debe quedarse con solo ese enlace; además contradecía HU-04.3d. Se corrigió en la especificación y en el plan, que decía lo mismo: la columna desaparece solo si ninguna de sus acciones está permitida.

## Refutación o ajuste del autor

Pendiente.
