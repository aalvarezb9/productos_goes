# 19 · Carga inicial idempotente con resumen detallado (B3)

## Prompt del autor

> Si alguien edita un producto desde la API, y se corre de nuevo el script, hay que ignorar. El principio es la idempotencia por la clave ÚNICA

(Respuesta a la pregunta de la IA sobre qué hacer, en una segunda ejecución, con un producto cuyo UPC ya existe: ignorarlo o actualizarlo.)

## Propuesta de la IA

- La IA propuso ignorar los productos existentes, y actualizar solo los usuarios y las filas rechazadas. El autor confirmó el principio de ignorar y lo formuló como regla general: idempotencia por la clave única.
- **Ajuste de la IA al aplicar la regla.** Se aplicó de forma uniforme a todas las tablas (`ON CONFLICT DO NOTHING`), también a usuarios y filas rechazadas, descartando su propia propuesta de actualizarlos: una sola regla es más fácil de explicar, y evita que repetir la carga deshaga un cambio de contraseña.
- `LoadService.load(csvText)`: clasifica el CSV y lo guarda todo en **una sola transacción**, en este orden: categorías, subcategorías, productos, filas rechazadas y usuarios. Las inserciones son por lotes (`orIgnore().returning(...)`), y los identificadores de las subcategorías se resuelven con un `Map` en memoria, sin una consulta por fila.
- Resumen (`LoadSummary`): total de filas; por cada tabla, cuántos registros se crearon y cuántos ya existían; las filas normalizadas con cada cambio; y las rechazadas con su línea, motivo y texto original. Los usuarios por defecto (`admin` y `manager`) están en `default-users.ts` y se pueden sustituir con `options.users`.
- SDD: los tests con la base real (`pnpm test:db`) se escribieron primero y fallaron por la causa esperada. Comprueban: totales de la primera carga (5 categorías, 17 subcategorías, 111 productos, 9 rechazadas, 2 usuarios, y `111 + 9 = 120`), el contenido guardado (la línea 62 bajo `LAC-YOG`, la descripción completa de la línea 116, la descripción vacía de la línea 76, la auditoría tal cual y un UPC con cero inicial), la segunda carga (nada nuevo, mismas cantidades), que un producto editado no se pisa, que una contraseña cambiada no se pisa y que si falla un paso (se fuerza con un usuario de rol inválido) no queda ningún dato parcial.
- Verificación: 37 pruebas de base real, 87 unitarias, `typecheck`, lint y build en verde, sin bases temporales sobrantes.

## Refutación o ajuste del autor

Pendiente.
