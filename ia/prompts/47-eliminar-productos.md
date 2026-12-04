# 47 · Eliminar productos con confirmación (F10)

## Prompt del autor

> Sí, incluye el modal

(Respuesta a mi propuesta de F10, que incluía el modal "¿Eliminar el producto {UPC}? Esta acción no se puede deshacer.", y a mi pregunta de si aprobaba el commit de F9 y lo subía. Entendí las dos cosas: se hizo el commit y el push de F9 (`54f6f6e`), y se empezó F10 con el modal.)

## Propuesta de la IA

- `deleteProduct` en `api/products.ts` (`GET /products/:id/delete`, sin cuerpo y con el token en `Authorization`, que pone el cliente) y el componente `DeleteProductModal`, con su carpeta: confirmación con el UPC, "Cancelar" y "Eliminar". Cancelar, la equis y Escape cierran sin enviar nada; pulsar fuera no cierra; al confirmar, el botón se desactiva mientras envía.
- "Eliminar" va dentro de `<Can action="delete">` en el listado (un botón por fila, que dice de qué producto es) y en el detalle. En el listado se recarga al terminar; en el detalle se vuelve al listado, porque el producto ya no existe.
- Un 404 (otro usuario ya lo eliminó) muestra el mensaje de la API y actualiza la pantalla (HU-02.8d); cualquier otro error deja la confirmación abierta para reintentar.
- **Matriz de permisos (T2.6):** los specs del listado y del detalle recorren `PERMISSIONS` y comprueban, para cada rol, que "Nuevo producto", "Editar" y "Eliminar" existen solo si el rol puede la acción, y que "Ver" y la columna "Acciones" están siempre.
- SDD y solo pruebas de pantallas y componentes. Resultado: 524 pruebas, `typecheck`, `lint` y `build` en verde. Prueba de mutación con 10 fallos, ejecutada solo contra los specs afectados para no repetir la espera de F9: todos rompen pruebas.

**En un navegador real, con la API y la base de datos:** creé un producto de prueba por la API y lo eliminé desde la interfaz. La confirmación decía "¿Eliminar el producto 999000333444? Esta acción no se puede deshacer."; "Cancelar" no envió ninguna petición; confirmar envió un `GET` sin cuerpo, mostró "Producto eliminado", quitó la fila (de 112 a 111) y volvió a pedir el listado. Con el manager, ni el listado ni el detalle tienen un solo botón restringido, pero siguen el "Ver" y la columna "Acciones". La base quedó en sus 111 productos, sin restos de la prueba.

Una limitación de la comprobación: el navegador enmascara en la salida la ruta y las cabeceras de la petición de borrado, así que la confirmación de que fue el borrado correcto es el estado de la base de datos (el producto ya no existe) y las pruebas del modal, que sí comprueban el método, la ruta, el token en `Authorization` y la ausencia de cuerpo.

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer. El lint sí marcó 5 problemas de formato en un spec (el formateador y la regla de lint no coinciden en un caso) y se corrigió con `eslint --fix`.

## Refutación o ajuste del autor

Pendiente.
