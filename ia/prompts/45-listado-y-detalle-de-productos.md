# 45 · Listado y detalle de productos (F8)

## Prompt del autor

> Sí, muéstralos así

(Respuesta a mi propuesta de mostrar la categoría y la subcategoría como código, `BEB` y `BEB-ENE`, sin inventar etiquetas, porque ni el CSV ni la API traen nombres. Origen de la tarea: HU-02.1 y HU-02.2, HU-04.1 y HU-04.2.)

## Propuesta de la IA

- `api/products.ts` (`Product`, `listProducts`, `getProduct`), el hook `useRemoteData` y tres componentes, cada uno en su carpeta: `ProductsTable` (columnas "Descripción", "UPC", "Categoría", "Subcategoría", "Fecha de alta", "Última modificación" y "Acciones"; estados de carga, error con "Reintentar" y vacío), `ProductDetail` (los ocho datos y "Volver al listado") y `AuthenticatedPage` (guard, barra y título). Páginas `/products` y `/products/[id]`.
- La columna "Acciones" solo lleva "Ver" porque "Nuevo producto", "Editar" y "Eliminar" llegan con F9 y F10 (decisión 79); así F8 no deja botones sin función y coincide con HU-04.3.
- Pruebas solo de pantallas y componentes, como pidió el autor: 5 specs (tabla, detalle, página contenedora y las dos páginas). Resultado: 391 pruebas, `typecheck`, `lint` y `build` en verde. Prueba de mutación con 4 fallos a propósito: cada uno rompió pruebas (decisión 84).
- **Hallazgos:** (1) un componente de datos montado bajo `AuthProvider` sin `RequireAuth` pide los datos antes de que la sesión esté registrada en el cliente, porque React ejecuta los efectos de los hijos antes que los del padre; en la aplicación no ocurre y los specs ahora lo montan igual (decisión 81). (2) Al existir la ruta `/products/[id]`, la regla de Next marcó un `<a href>` de ejemplo en un spec anterior (`Can.spec`); se cambió por `Link`.

**En un navegador real, con la API y los 111 productos de la base:** la tabla tiene 111 filas, 111 UPC únicos de 12 dígitos, uno con cero inicial y uno sin descripción (con el guion), cifras que coinciden con la base de datos; 111 enlaces "Ver" y ningún botón de editar o eliminar. El detalle muestra los ocho datos. Con el id 99999 sale el toast "El producto 99999 no existe", la pantalla lo explica y no enseña datos. El manager ve el mismo listado, solo con "Ver". Con un token falso, la API responde 401 y el Front muestra el toast "Token inválido", descarta la sesión y lleva a `/login` (HU-03.7); este último caso lo observé desde un iframe del mismo origen, porque una primera comprobación salió vacía solo por la latencia de la herramienta.

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer en esta tarea; los errores de lint que sí salieron eran reales, con mensaje.

## Refutación o ajuste del autor

Pendiente.
