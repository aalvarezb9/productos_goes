# 30 · Eliminar producto (B5)

## Prompt del autor

> El borrado es físico

(Respuesta a la pregunta de la IA sobre si el borrado debía ser físico (`DELETE` en la base) o lógico (marcar como eliminado). La IA proponía el físico.)

## Propuesta de la IA

- `GET /products/:id/delete`, solo para el admin (`@Roles(Role.ADMIN)`), tal como define el PDF. Responde `{ status: 200, data: null }`.
- **Borrado físico en una sola operación**: `DELETE ... WHERE id = :id` por la llave primaria; si no afectó ninguna fila, el servicio responde 404 "El producto N no existe". No hay una consulta previa para comprobar que existe. Al borrarse la fila, el `upcCode` queda libre y se puede volver a usar.
- Al ser un GET no tiene body: el token va en `Authorization: Bearer`. `ProductParamsDto` valida el id (400 para `abc`, `0`, `-1`, `1.5` o un valor fuera del rango de la base).
- **Documentación**: nuevo decorador `ApiEmptyEnvelope` para documentar una respuesta `{ status, data: null }`.
- **Aviso de seguridad** dejado en el `CLAUDE.md`, para el apartado "Supuestos y decisiones" del README: eliminar con un GET es poco seguro, porque un navegador, una vista previa de enlaces o un rastreador pueden ejecutarlo sin querer. El PDF lo exige así y se cumple.
- Según el feedback anterior del autor (un spec por clase), los casos se añadieron a los specs existentes del servicio, del controlador, de la prueba con base real y de Swagger, sin archivos nuevos.
- SDD: los tests se escribieron primero y fallaron por la causa esperada (15). Cubren: el servicio borra por id sin consulta previa y responde 404; el controlador responde 200 con `data: null` y el producto desaparece del listado, 403 para el manager sin borrar, 404, doble borrado (la segunda vez 404), id inválido, 401/400 y Swagger; y la base real comprueba que la fila desaparece, que no se tocan otros productos, que el UPC se puede reutilizar y que se resuelve con una sola operación.
- Verificación: 326 pruebas unitarias, 107 con base real, `typecheck`, lint y build en verde. Con la API real y la base de desarrollo, solo de lectura: manager 403, id inexistente 404, id inválido 400, sin token 401 y Swagger documenta la ruta; los 111 productos siguen intactos.

## Refutación o ajuste del autor

Pendiente.
