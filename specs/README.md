# Especificaciones del backend

Base del desarrollo guiado por especificaciones (SDD): cada criterio se convierte primero en un test que falla, y el código se escribe para satisfacerlo. Las especificaciones salen de los criterios de aceptación del enunciado (`PruebaTecnica_Productos_UPC.pdf`) y reflejan las decisiones tomadas durante el diseño. Donde una decisión se aparta del texto del PDF, la especificación lo marca como **Desviación**.

## Convenciones

- Formato: **Dado / Cuando / Entonces**. Cada criterio lleva un identificador `HU-xx.n` que coincide con el numeral del PDF cuando existe, y `HU-xx.nb`, `HU-xx.nc`… para los que añade el diseño.
- Ámbito: estas especificaciones cubren el **backend**. Los criterios que solo aplican al Front se listan al final de cada historia y se especifican con la parte del Front.
- Respuestas exitosas: `{ status, data }`, donde `data` es un objeto (getOne), un arreglo de objetos (findAll / query) o `null`. La envoltura es para los endpoints que se consumen; quedan fuera `GET /auth/login` (devuelve `{ accessToken }`) y `GET /health` (formato nativo de Terminus).
- Respuestas de error: `{ status, data: null, message, detail? }`.
- Todas las peticiones llevan el header `X-Jwt-Secret`.
- Fechas en UTC ISO 8601 (`2026-01-15T14:30:00Z`). `upcCode` se expone como texto de 12 dígitos, con ceros a la izquierda.

## Índice

| Archivo | Historia | Prioridad |
|---|---|---|
| [HU-01](HU-01-carga-inicial.md) | Estructura del catálogo y carga inicial | Must |
| [HU-02](HU-02-gestion-de-productos.md) | Gestión de productos (CRUD) | Must |
| [HU-03](HU-03-autenticacion.md) | Autenticación | Must |
| [HU-04](HU-04-consulta-manager.md) | Consulta de productos (rol manager) | Must |
| [HU-E1](HU-E1-pruebas-automatizadas.md) | Pruebas automatizadas | Extra |
| [HU-E2](HU-E2-monitoreo-de-salud.md) | Monitoreo de salud | Extra |

HU-E3 (selección dependiente Categoría → SubCategoría) es solo de Front y se especifica con esa parte.

## Desviaciones respecto al PDF

| Criterio del PDF | Decisión | Motivo |
|---|---|---|
| HU-01.3: se cargan todas las filas "tal como vienen" | 111 filas van a `products` y 9 a `load_rejects` con su línea original y su motivo; 4 filas se normalizan | Lo que no pasa las validaciones se aparta y se reporta, sin adivinar |
| Forma de las respuestas (no definida, salvo el login) | `{ status, data }` en los endpoints que se consumen, excepto el login y `/health` | Estructura estándar; el login conserva `{ accessToken }` como pide HU-03.1 |
| HU-02.10: error inesperado con mensaje técnico completo | Un `Error` devuelve mensaje y detalle; cualquier otro valor lanzado devuelve "Error desconocido" | Evitar que la API caiga ante valores lanzados que no son errores |
| HU-02.9: token en el body al eliminar | El borrado es un GET, que no lleva body: el token va en `Authorization: Bearer` | El PDF define el borrado como `GET /products/:id/delete` |

## Supuestos del diseño

- `upcDescription` es opcional: el PDF solo declara obligatorios `upcCode`, `categoryCode` y `subCategoryCode`, y la línea 76 del CSV trae la descripción vacía.
- Una subcategoría se identifica por la pareja `(categoryCode, subCategoryCode)`.
- Si falta el header `X-Jwt-Secret`, la API responde 400.
