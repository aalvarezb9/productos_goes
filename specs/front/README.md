# Especificaciones del Front

Base del desarrollo guiado por especificaciones (SDD) para `web/`: cada criterio se convierte primero en un test que falla, y el código se escribe para satisfacerlo. Salen de los criterios de aceptación del enunciado (`PruebaTecnica_Productos_UPC.pdf`) que el backend dejó marcados como "solo de Front", más tres requisitos transversales del autor. El diseño está en [`ia/planes/02-plan-frontend.md`](../../ia/planes/02-plan-frontend.md). Complementan las del backend (`specs/HU-*.md`).

## Convenciones

- Formato **Dado / Cuando / Entonces**. Los identificadores `HU-xx.n` coinciden con el numeral del PDF; `HU-xx.nb`, `HU-xx.nc`… son criterios que añade el diseño. Los transversales se llaman `T1`, `T2` y `T3`.
- Rutas: `/login`, `/products` y `/products/:id`. Crear y editar no tienen ruta propia: son una **modal** que se abre desde el listado ("Nuevo producto", "Editar") y desde el detalle ("Editar"). La raíz `/` lleva a `/products` si hay sesión y a `/login` si no.
- SPA: todas las páginas son Client Components; el token vive en `localStorage`.
- Peticiones: `X-Jwt-Secret` en todas, incluido el login; `Authorization: Bearer` en las lecturas y en el borrado (es un `GET`, sin body); el token **en el body** (campo `token`) al crear y editar. El Front tolera respuestas `{ status, data }` y respuestas directas.
- Fechas en pantalla: UTC ISO 8601 sin milisegundos, tal como las devuelve la API (`2026-01-15T14:30:00Z`).
- Textos de la interfaz en español.

## Índice

| Archivo | Contenido |
|---|---|
| [transversales.md](transversales.md) | T1 indicador de carga · T2 ocultar lo que no se puede hacer · T3 todo error o mensaje en un toast |
| [HU-03-sesion.md](HU-03-sesion.md) | Login, sesión en `localStorage` y cierre de sesión |
| [HU-02-gestion-de-productos.md](HU-02-gestion-de-productos.md) | Tabla, detalle, formulario, duplicados, auditoría y eliminar |
| [HU-04-consulta-manager.md](HU-04-consulta-manager.md) | Vista del rol manager |
| [HU-E3-seleccion-dependiente.md](HU-E3-seleccion-dependiente.md) | Categoría → SubCategoría |

## Textos fijos de la interfaz

Quedan fijados aquí para que las pruebas y la pantalla coincidan.

| Dónde | Texto |
|---|---|
| Login | Campos "Usuario" y "Contraseña"; botón "Iniciar sesión" |
| Barra superior | Nombre de la aplicación, el usuario con su rol y "Cerrar sesión" |
| Listado | Botón "Nuevo producto"; columnas "Descripción", "UPC", "Categoría", "Subcategoría", "Fecha de alta", "Última modificación" y "Acciones"; acciones "Ver", "Editar" y "Eliminar" |
| Formulario | "UPC", "Descripción", "Categoría", "Subcategoría", "Fecha de alta", "Agregado por", "Fecha de modificación", "Modificado por"; botones "Guardar" y "Cancelar" |
| Confirmación de borrado | "¿Eliminar el producto {UPC}? Esta acción no se puede deshacer." con "Cancelar" y "Eliminar" |
| Toasts de éxito | "Sesión iniciada", "Sesión cerrada", "Producto creado", "Producto actualizado", "Producto eliminado" |
| Toasts de error | El `message` de la API; "No se pudo conectar con el servidor"; "Ocurrió un error inesperado"; "Revisa los campos marcados" |

## Desviaciones respecto al PDF

| Criterio del PDF | Decisión | Motivo |
|---|---|---|
| HU-02.9: el token va en el body al crear, editar y eliminar | Al crear y editar va en el body; al eliminar va en `Authorization` | Eliminar es un `GET` (`/products/:id/delete`), que no tiene body |
| HU-02.1: la tabla muestra la categoría y la subcategoría | Se muestran sus códigos | Ni el CSV ni la API traen nombres: `categories.name` es siempre `null` y las subcategorías no tienen nombre |
