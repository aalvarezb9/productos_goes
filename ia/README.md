# Uso de IA en esta prueba

## Herramientas

- Claude Code (CLI de Anthropic), modelo Claude Sonnet 5.5.

## Cómo se usó

La IA se usó como asistente de análisis, diseño e implementación, siempre bajo revisión del autor:

- Análisis del enunciado (PDF) y de los datos de entrada (CSV).
- Implementación por tareas pequeñas, con un commit por tarea. Ningún commit se ejecuta sin que el autor vea antes el mensaje y los archivos y lo apruebe.
- Las reglas del proyecto que se le dieron a la IA están en [`CLAUDE.md`](../CLAUDE.md).

## Organización

- [`prompts/`](prompts/): un archivo por tema, numerado. Cada uno recoge el prompt del autor, la propuesta de la IA y la refutación o ajuste del autor.
- [`planes/`](planes/): planes o diseños generados por la IA, con una nota final de lo que cambió al implementarlos.

## Decisiones: qué se aceptó, modificó y descartó

| # | Propuesta de la IA | Resultado | Motivo |
|---|---|---|---|
| 1 | Un único plan de implementación para todo el proyecto | Modificado: se divide en partes, empezando por el backend | Planificar y revisar por partes es más manejable |
| 2 | TypeORM como ORM | Aceptado | Integración directa con Nest y migraciones sin paso de generación en Docker |
| 3 | Filas sucias del CSV: normalizar lo inequívoco y mandar el resto a `load_rejects` con motivo | Aceptado | La carga debe comunicar qué se hizo y capturar los errores para quien ejecuta el proceso |
| 4 | Reinicio automático con `restart: unless-stopped` en Docker | Aceptado | pnpm no reinicia procesos; Docker levanta el proceso si termina por un error no controlado |
| 5 | Plan de backend sin guard de roles detallado, sin Swagger, sin envoltura de respuesta y con las migraciones ejecutadas al arrancar | Modificado: guard y decorador de roles especificados, Swagger en cada endpoint, respuesta `{ status, data }`, filtro de errores con rama final "Error desconocido", lógica en servicios y `synchronize: false` con migraciones siempre | Observaciones del autor sobre arquitectura y seguridad del esquema |
| 6 | Entidades sin tipos compartidos | Modificado: todo modelo de datos tipado, con interfaces base (`Identifiable`, `Coded`, `Auditable`) y mixins de TypeORM que las implementan | Evitar duplicar columnas y `any`; los patrones comunes se declaran una sola vez |
| 7 | Envolver todas las respuestas en `{ status, data }`, incluido el login | Modificado: `GET /auth/login` queda fuera de la envoltura y devuelve `{ accessToken }` | Es el estándar de la industria para autenticación y coincide con HU-03 |
| 8 | `GET /products` devuelve `{ status, data: [...] }` y no un arreglo directo | Aceptado | La UI se encarga de tolerar la respuesta envuelta |
| 9 | Esqueleto con el CLI de Nest instalado (v12) | Modificado por la IA: se usa `@nestjs/cli@11` | El CLI 12 genera Vitest y oxlint; el enunciado exige Jest (HU-E1) |
| 10 | Línea 62 del CSV (`lac` / `lac-yog`): crearía una categoría y una subcategoría duplicadas | Aceptado: normalizar a mayúsculas, como el `trim` de la línea 54 | El objetivo de poblar los datos es normalizar para que `a` y `A` sean lo mismo |
| 11 | Instalar `typeorm` con la última versión (1.1.4) | Modificado por la IA: se fija `typeorm@^0.3.31` | `@nestjs/typeorm` 11 admite ambas, pero la línea 0.3 es la estable y más documentada |
| 12 | Probar con la base en el puerto 5433, sin tocar el servicio de Windows | Modificado: el autor liberó el 5432 | El `.env` y el compose del repo usan 5432, y así se prueba exactamente lo que verá el evaluador |
| 13 | Clases abstractas de TypeORM para los tipos base | Modificado por la IA: mixins (`WithId`, `WithCode`, `WithAudit`) | TypeScript solo permite herencia simple y una entidad necesita varios patrones a la vez (`Product` necesita `id` y auditoría) |
| 14 | Garantizar solo en la carga que los códigos estén en mayúsculas | Modificado por la IA: además, `CHECK (code = upper(code))` en la base | Ninguna ruta puede guardar `lac` y `LAC` como códigos distintos |
| 15 | Probar el esquema solo con pruebas unitarias | Modificado por la IA: `pnpm test:db` contra PostgreSQL real, en una base temporal | Las restricciones (únicos, FK, CHECK) solo se prueban de verdad en la base |
| 16 | Detectar duplicados con un `Set` | Modificado por la IA: un `Map` indexado por `UpcCode` | Mismo costo O(1), pero hay que informar la línea de la primera aparición y distinguir duplicado exacto de UPC repetido |
| 17 | Línea 81 (`LAC-LEC` bajo `BEB`) rechazada por inconsistencia | Aceptado, con la regla de la categoría dominante por subcategoría | Es independiente del orden del archivo y no supone que el código lleve el prefijo de su categoría |
| 18 | Rechazar solo 8 filas | Modificado: son 9; la línea 101 trae el 30 de febrero (`2026-02-30`) | La fecha no existe y no tiene una corrección inequívoca; el análisis previo solo comprobaba el formato |
| 19 | Ignorar productos existentes, pero actualizar usuarios y filas rechazadas | Modificado: ignorar todo conflicto de clave única (`ON CONFLICT DO NOTHING`) | El principio es la idempotencia por la clave única; repetir la carga no debe pisar ediciones hechas desde la API |
| 20 | Dejar `@nestjs/config` 12 porque su `peerDependencies` admite Nest 11 | Modificado por la IA: `@nestjs/config@^4` | La 12 es solo ESM y Jest (CommonJS) no puede cargarla; se detectó al correr los tests. Misma causa que con Swagger y el CLI de Nest |
| 21 | `CSV_PATH` relativo a la raíz del repo | Modificado por la IA: `../data/productos.csv`, relativo a `api/` | La API siempre se ejecuta desde `api/` (igual que `../.env`); en Docker se pasa la ruta absoluta |
| 22 | Autenticar con `@nestjs/passport` y `passport-jwt` (decisión previa del autor) | Modificado por el autor: guard propio (`JwtAuthGuard`) con `jsonwebtoken` | Passport es una capa más; un guard propio basta para validar el token y encaja mejor con el secreto por petición |
| 23 | Firmar el login con `@nestjs/jwt` | Modificado por la IA, aprobado por el autor: `jsonwebtoken` directo | `@nestjs/jwt` está pensado para un secreto fijo del módulo y aquí el secreto llega en cada petición |
| 24 | Sin `request.user` en una ruta con `@Roles()`: responder 403 | Modificado por la IA, aprobado por el autor: 401 | No hay una identidad que autorizar; un 403 diría que hay un usuario sin permiso |
| 25 | Fechas con `toISOString()` (`.000Z`) | Modificado: formateador propio sin milisegundos, aprobado por el autor | El criterio de aceptación pide `2026-01-15T14:30:00Z`; se usa el mismo formateador al recibir y al devolver |
| 26 | Detalle del producto con `findOne` y relaciones | Modificado por la IA: constructor de consultas | `findOne` con relaciones ejecuta dos consultas; el detalle debe resolverse con una sola |
| 27 | Mapear entidades a DTO con funciones manuales (`toProductDto`, `.map`) en los servicios | Modificado por el autor: `plainToInstance` con `@Expose()` y `@Transform()` en el DTO, y una regla de ESLint que prohíbe el mapeo manual | El mapeo declarativo vive junto al DTO, no se filtran campos no declarados y la regla impide que vuelva a pasar |
| 28 | `PUT` y `PATCH` como edición parcial | Modificado por la IA, aprobado por el autor: ambos hacen un reemplazo completo | El enunciado exige `upcCode`, `categoryCode` y `subCategoryCode` también al editar; es más simple y evita estados a medias |
| 29 | Normalizar `categoryCode` y `subCategoryCode` solo en la carga | Modificado por la IA, aprobado por el autor: también al recibirlos en crear y editar | `a` y `A` son el mismo código en todas las entradas |
| 30 | Exigir los cuatro campos de auditoría al crear y editar | Modificado por la IA: son opcionales, con valores por defecto (fecha actual y usuario autenticado; al editar se conservan `dateAdded` y `addedBy`) | Las reglas de negocio solo declaran obligatorios tres campos; el Front sí los envía y se guardan tal como llegan |
| 31 | Un archivo de pruebas por acción (`products-write.*`) | Descartado por el autor: un spec por clase, con los casos de uso añadidos al existente | Evita duplicar el montaje y fragmentar las pruebas de una misma clase |
| 32 | Borrado de productos (físico o lógico) | Aceptado por el autor: físico | Es lo que pide el PDF ("desaparece del listado"), mantiene el modelo simple sin columna nueva ni filtros en cada consulta, y libera el `upcCode` |
| 33 | Adaptar `/health` a la envoltura `{ status, data }` para que todo el API hable el mismo formato | Descartado por el autor: `/health` usa el formato nativo de Terminus, también en su 503 | La envoltura es para endpoints que se consumen; `/health` no se consume, lo leen herramientas de monitoreo y Docker, que solo miran el código HTTP. Un filtro propio de la ruta deja pasar el cuerpo de Terminus, que indica qué componente cayó |
| 34 | `@nestjs/terminus` en su última versión | Modificado por la IA: `@nestjs/terminus@^11.1.1` | La 12.x es de Nest 12; misma causa que con `@nestjs/config`, Swagger y el CLI |
| 35 | Medir la cobertura solo con `pnpm test` (sin base de datos) | Modificado por la IA: `pnpm test:cov` junta las pruebas unitarias y las de base real, con umbrales (90 % sentencias, funciones y líneas; 80 % ramas) | `pnpm test` deja en 0 los repositorios, la carga y las migraciones porque solo los ejercita PostgreSQL real; la cifra real es 97,1 % de sentencias |
| 36 | Excluir de la cobertura solo los puntos de entrada (`main.ts`, `cli/`, `data-source.ts`) y las pruebas | Decisión de la IA, para que el autor la revise | Se verifican ejecutándolos; no se excluyó ningún código con lógica de negocio |
| 37 | Mantener `test:e2e` y `test/jest-e2e.json` del esqueleto de Nest | Descartado por la IA | Configuración de ejemplo sin pruebas, que habría fallado con "no tests found" |
| 38 | Interfaz del Front con Tailwind y componentes propios | Modificado por el autor: `react-bootstrap` con Bootstrap 5 | Es más rápido; el PDF no exige diseño |
| 39 | Formularios con `react-hook-form` y `zod`, pruebas con Jest y Testing Library | Aceptado | El autor iba a proponer las mismas librerías; Jest lo pide HU-E1 |
| 40 | Instalar la última versión de `@testing-library/jest-dom` (8.x) | Modificado por la IA: `^6` | La 8.x pide `vitest` como peer; con Jest va la 6.x. Se verificaron los `peerDependencies` de todo el Front antes de planificar |
| 41 | Un spinner en cada pantalla o petición | Modificado por la IA, a partir del requisito del autor ("toda petición"): contador global en el cliente HTTP, un único `GlobalSpinner` en el `layout` y una regla de ESLint que prohíbe `fetch` fuera del cliente | Un spinner por pantalla no garantiza "toda": bastaría olvidarlo en una; así lo garantiza el único punto por el que pasan las peticiones |
| 42 | Ocultar solo "crear, editar y eliminar" al manager, como un caso de la tarea de borrado | Modificado por la IA, a partir del requisito del autor: una tabla de permisos central, `usePermissions` y `<Can>`; todo botón restringido se oculta, no se deshabilita | Que no dependa de acordarse en cada pantalla, y que se pueda probar con una matriz de rol por acción |
| 43 | Mostrar errores y mensajes con alertas en cada pantalla | Modificado por la IA, a partir del requisito del autor: un único almacén de notificaciones, un `ToastHost` en el `layout` y el cliente HTTP que notifica por sí solo; `alert` prohibido por ESLint | Una pantalla no puede olvidarlo, y los errores de la API (incluido el detalle técnico de HU-02.10) siempre llegan al usuario. Los errores de campo siguen también junto al campo, por accesibilidad |
| 44 | La columna "Acciones" desaparece para el manager | Modificado por la IA al releer las especificaciones: la columna se queda con "Ver", que es una acción permitida a todos los roles; solo desaparece si ninguna de sus acciones está permitida | Era una incoherencia propia entre la especificación y la tabla de permisos (el manager tiene `view`) |
| 45 | Usar tal cual el esqueleto de `create-next-app` | Modificado por el autor ("borra esos ejemplos, no se adaptan a lo que queremos"): se genera en una carpeta temporal y se copia solo lo necesario | Descartado: imágenes de muestra, `globals.css`, `page.module.css`, `README.md`, fuentes de Google, su `.git` y su configuración de ESLint |
| 46 | Dejar `cacheComponents` y `partialPrefetching` que el esqueleto de Next 16 activa en `next.config.ts` | Descartado por la IA | Son funciones experimentales que cambian cómo se renderiza y no encajan con una SPA que lee `localStorage` en el cliente |
| 47 | ESLint 10 (el que trae el esqueleto) | Modificado por la IA: ESLint 9 | Misma línea que el backend; `typescript-eslint` y `eslint-config-next` admiten las dos |
| 48 | Versionar el `AGENTS.md` que `next dev` escribe en cada arranque | Descartado por la IA: se ignora en `web/.gitignore` | Lo regenera Next cada vez y no es parte del proyecto |
| 49 | Carpetas `app/` y `src/` separadas | Modificado por la IA: todo bajo `src/` (`src/app`, `src/api`…) con el alias `@/*` | Convención de Next y un solo lugar para el código |
| 50 | Importar `jest-dom` una sola vez en `jest.setup.ts` y usar sus comparadores (`toBeVisible`, `toBeDisabled`, `toHaveAccessibleName`…) | Aceptado por el autor | Hace las pruebas de interfaz mucho más legibles |
| 51 | `jest.config.ts` | Modificado por la IA: `jest.config.mjs` | El `.ts` obliga a instalar `ts-node` solo para leer la configuración |
| 52 | Usar el entorno `jsdom` de Jest tal cual | Modificado por la IA: un entorno propio (`jest.environment.mjs`) que expone `Response`, `Request` y `Headers` de Node | jsdom no los trae y las pruebas del cliente HTTP necesitan respuestas reales; así se evitan objetos a medias y `as unknown as`. Lo descubrió una comprobación temporal, no la prueba de humo |
| 53 | Dejar `fetch` sin definir en las pruebas | Modificado por la IA: `fetch` protegido por defecto y `localStorage` limpio entre pruebas | Una prueba que olvide simularlo falla con un mensaje claro en lugar de salir a la red o pasar por casualidad; nada guardado en el navegador pasa a la prueba siguiente |
| 54 | Contador con `begin()` y `end()` que llama el cliente HTTP | Modificado por la IA y aceptado por el autor: solo se exporta `track(operación)`, que sube la cuenta, espera y la baja siempre en un `finally` | Quien llama no puede olvidar el `end()` y dejar el spinner pegado; cubre éxito, error de API, fallo de red y una operación que lanza antes de devolver la promesa |
| 55 | Spinner que se muestra solo si hay una petición | Modificado por la IA: capa a pantalla completa con z-index 1085 (sobre los modales de Bootstrap, bajo los toasts) | Bloquea el doble clic mientras se espera y deja leer y cerrar un aviso |
| 56 | Dejar el contador global entre pruebas | Modificado por la IA: `jest.setup.ts` lo reinicia después de cada prueba | Una petición sin terminar en una prueba activaría el spinner en todas las siguientes; quedó descubierto porque 3 pruebas del spinner fallaban (la prueba del entorno se escribió primero) |
| 57 | Los errores se quedan hasta que el usuario los cierre; las confirmaciones, 4 s | Rechazado por el autor: todos se cierran a los 4 segundos | Criterio único y simple. Consecuencia que queda a la vista: el desplegable "Ver detalle técnico" dura lo mismo que el toast (ver prompt 41) |
| 58 | Usar el componente `Toast` de react-bootstrap | Modificado por la IA: toast dibujado con las clases de Bootstrap y el `CloseButton` de react-bootstrap | El `Toast` de react-bootstrap fija `aria-live="assertive"` después de las propiedades recibidas y dibuja un `div` fijo (no admite `as`), así que HU T3.8 (cortés para lo que no es error) no se podía cumplir. Se descubrió con una prueba, y mi primer arreglo con `as` no tenía ningún efecto |
| 59 | Auto-cierre en el componente (`autohide` de `Toast`) | Modificado por la IA: el almacén gestiona los plazos con `setTimeout` | Se prueba con reloj simulado sin renderizar nada, y un mensaje repetido solo renueva el plazo del que ya está visible |
| 60 | Un `Map` por id y un índice por contenido (`Map<string, id>`) | Decisión de la IA | Cerrar uno y detectar un mensaje repetido son O(1); la más antigua es la primera clave del `Map`, también O(1) |
