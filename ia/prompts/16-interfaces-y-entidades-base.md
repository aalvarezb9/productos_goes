# 16 · Interfaces y entidades base (B2)

## Prompt del autor

> Empieza y sube el commit pendiente

(Respuesta a la propuesta de hacer `feat(db): agregar interfaces y entidades base` y de subir el commit `d35af57`, que se subió antes de empezar.)

## Propuesta de la IA

- Tres interfaces en `common/interfaces/`: `Identifiable { id }`, `Coded { code }` y `Auditable` (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`).
- Para `Auditable`, `timestamptz` en las fechas y `varchar` en los usuarios, sin valores por defecto, porque el formulario envía los datos tal como el usuario los ve. El autor no objetó la propuesta.
- **Cambio de diseño respecto al plan:** el plan hablaba de clases abstractas de TypeORM, pero TypeScript solo permite herencia simple y `Product` necesita `id` y auditoría a la vez. Se implementaron **mixins** (`WithId`, `WithCode`, `WithAudit`) que se componen sobre `RootEntity`, por ejemplo `WithAudit(WithId(RootEntity))`. `WithCode` acepta `{ primary: true }` para `categories`, cuya llave primaria es el código. Se actualizaron el `CLAUDE.md` y el plan.
- SDD: el spec se escribió primero y falló por la causa esperada. Lee el registro de metadatos de TypeORM, sin base de datos, y comprueba columnas, tipos y nombres, la composición sin duplicados y, con `@ts-expect-error`, que una entidad no expone campos de mixins que no usa.
- Verificación: `typecheck`, 48 pruebas Jest, lint y build en verde.

Incidencias: una prueba esperaba que TypeORM guardara `generated: 'increment'` en las opciones de la columna, pero lo guarda en un registro aparte (`generations`); se corrigió la prueba. Prettier separó un comentario de ESLint de la línea con `any`; se cambió a un bloque `eslint-disable` / `eslint-enable` con justificación.

## Refutación o ajuste del autor

Pendiente.
