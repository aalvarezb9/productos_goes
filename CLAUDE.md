# Aplicación fullstack de gestión de productos por roles.

Prueba técnica "Catálogo de Productos UPC". Fuente de verdad: `PruebaTecnica_Productos_UPC.pdf` (un nivel arriba). Entrega: repo público antes de las 10:00 p. m. (hora de El Salvador); los commits posteriores no cuentan. Después hay una defensa técnica de 30–45 min con un cambio en vivo, así que todo el código debe poder explicarse.

## Reglas generales

- NestJS para el backend, el cual será una sola aplicación dividida por módulos.
- NextJS para la UI, tipada usando typescript. Será SPA.
- NodeJS 22 LTS.
- Aplicación dockerizada orquestada por un docker-compose escalable que debe verificar health en los servicios proveídos.
- Los Dockerfile deben ser multi-stage para crear ejecutables livianos. Se debe usar pnpm para reiniciar automáticamente la aplicación en caso de un error no controlado.
- Usar Spec Driven Development para trabajar sobre una base de casos de uso, y así adaptar el código al test; no al revés.
- El desarrollo se dará por terminado cuando se cumplan TODOS los criterios de aceptación, incluyendo los extras.
- El formato de commits debe ser siguiendo "conventional commits", y se deben hacer por cada tarea hecha. Cada commit no debe llevar la firma de IA.
- Priorizar algoritmos y estructuras de datos de complejidad O(1) en la medida de lo posible, tanto en BD, API y UI (ver sección "Rendimiento y complejidad").

## Stack y estructura

- Backend: NestJS + TypeScript, PostgreSQL 16, ORM con migraciones (TypeORM o Prisma).
- Frontend: Next.js (App Router) + TypeScript. Todo en Client Components (`'use client'`): el token vive en `localStorage`, por lo que no hay SSR/SSG de datos. Configurar `output: 'standalone'`.
- Dependencias de Nest: todas las `@nestjs/*` en la línea 11 (CommonJS). `pnpm add` instala por defecto la última, que puede ser la 12, solo ESM y no compatible con Jest ni con Nest 11 (pasó con `@nestjs/config`, `@nestjs/swagger` y `@nestjs/cli`); fijar siempre la versión mayor, por ejemplo `pnpm add @nestjs/config@^4`, y comprobar con `pnpm test`. `typeorm` en la línea 0.3.
- Gestor de paquetes: pnpm. Node 22 LTS (`.nvmrc` con `22` y `engines` en cada `package.json`).
- Front: cada componente vive en su propia carpeta, `web/src/components/Nombre/`, con `Nombre.tsx`, su `Nombre.spec.tsx` y un `index.ts` que lo re-exporta, de modo que se importa como `@/components/Nombre`. Un componente nuevo nace así, nunca como un archivo suelto en `components/`. La lógica sin interfaz (sesión, permisos, JWT) va en `auth/`, `api/`, `notifications/` o `hooks/`, no en `components/`.
- Front: toda petición al backend pasa por el cliente HTTP único (`web/src/api/client.ts`), que alimenta un contador de peticiones en curso; el componente `GlobalSpinner`, montado en el `layout`, lo muestra mientras haya alguna pendiente (con éxito, con error o con fallo de red). Está prohibido llamar a `fetch` fuera del cliente (lo aplica ESLint), de modo que ninguna petición, presente o futura, se queda sin indicador.
- Front: todo botón, enlace o columna al que el usuario no tiene permiso se oculta (no se deshabilita). Va envuelto en `<Can action="...">`, que consulta la tabla de permisos por rol (`Map<Role, Set<Action>>`, O(1)); las rutas restringidas usan `RequireAuth` con la acción requerida. Es solo experiencia de usuario: la API impone los permisos (403).
- Front: todo error o mensaje se muestra en un toast (react-bootstrap), a través del almacén de notificaciones (`web/src/notifications/`), que alimenta un único `ToastHost` montado en el `layout`. El cliente HTTP notifica por sí solo todo error de la API (con el `detail` técnico si existe) y todo fallo de red; las confirmaciones y los errores inesperados del navegador también salen en un toast. Los errores de un campo concreto del formulario se muestran además junto al campo. Está prohibido `alert(...)` (lo aplica ESLint).
- Monorepo en `productos_goes/`:
  - `api/` backend NestJS, módulos: `auth`, `products`, `catalog` (categorías y subcategorías), `load`, `health`.
  - `web/` frontend Next.js.
  - `data/productos.csv` datos de entrada (UTF-8, comas, encabezado).
  - `ia/` documentación obligatoria del uso de IA (`README.md`, `prompts/`, `planes/`).
  - `docker-compose.yml`, `.env` (se incluye en el repo a propósito), `README.md`.
- Puertos: PostgreSQL 5432, API 3000, Front 3001.
- Capas en la API: controller → service → repository; DTOs con `class-validator` y `ValidationPipe` global.

## Modelo de datos

- `categories(code PK, name)`, `subcategories(id, code, category_code FK, UNIQUE(category_code, code))`, `products(id, upc_code BIGINT UNIQUE, upc_description, subcategory FK, date_added, updated_date, added_by, modified_by)`, `users(id, username UNIQUE, password, role)`.
- `UpcCode` son 12 dígitos y se guarda como numérico (`BIGINT`). Al mostrarlo, rellenar con ceros a la izquierda hasta 12.
- Fechas en `timestamptz`; la API las recibe y devuelve como UTC ISO 8601 (`2026-01-15T14:30:00Z`).
- El nombre del producto es `UpcDescription` (en la API: `upcDescription`).
- Una Categoría tiene muchas SubCategorías; una SubCategoría tiene muchos Productos; un producto pertenece a una sola SubCategoría.
- Tabla `load_rejects(row_number, raw_line, reason)` para las filas del CSV que no pueden ir a `products`.

## Carga inicial (HU-01)

- Comando documentado en el README: `pnpm load` (desarrollo, desde `api/`) y `pnpm load:prod` (compilado, dentro de Docker); imprime el resumen y termina con código 1 si falla. `POST /load` sin token llama al mismo servicio. El CSV se lee de `CSV_PATH` (por defecto `../data/productos.csv`, relativo a `api/`; en Docker `/data/productos.csv`).
- Idempotente por la clave única de cada tabla: `INSERT ... ON CONFLICT DO NOTHING`, dentro de una transacción. Correrla dos veces no duplica nada, y un registro existente (por ejemplo un producto editado desde la API) se ignora y nunca se pisa.
- Crea los usuarios `admin@prueba.local` / `Admin123!` (rol admin) y `manager@prueba.local` / `Manager123!` (rol manager). La contraseña se guarda legible (no hash) porque el documento exige poder consultarla en la base de datos. Documentar el riesgo en "Supuestos y decisiones".
- Devuelve un resumen: categorías, subcategorías, productos, filas rechazadas y usuarios.
- El CSV (120 filas) trae datos sucios y el documento exige no perder registros: no descartar nada en silencio. Lo que no cumpla las reglas se guarda en `load_rejects` y se reporta. Casos detectados:
  - Línea 3 y 17: fila idéntica (duplicado exacto, `Id` 2). Líneas 10 y 11: mismo `UpcCode` con distinto producto (`Id` 9 y 101).
  - 4 `UpcCode` mal formados: línea 32 (11 dígitos), 39 (`4.24E+11`), 45 (letra O en vez de cero) y 54 (espacios alrededor).
  - Línea 116: descripción con coma sin comillas (10 columnas). La línea 67 también lleva coma en la descripción, pero está bien entrecomillada y es válida.
  - Campos obligatorios vacíos: línea 76 (descripción), 86 (`CategoryCode`) y 91 (`SubCategoryCode`).
  - Línea 106: `DateAdded` con formato `15/03/2026 10:00`.
  - Línea 101: `DateAdded` `2026-02-30T10:00:00Z` (el 30 de febrero no existe; no hay corrección inequívoca, se rechaza).
  - Línea 62: `CategoryCode` `lac` y `SubCategoryCode` `lac-yog` en minúsculas (códigos que ya existen en mayúsculas).
  - Línea 81: `LAC-LEC` con categoría `BEB`, cuando todas las demás filas de `LAC-LEC` son `LAC`.
  - `Id` 50 repetido en las líneas 59 y 96 con productos distintos (el `Id` de origen no es clave).
  - Un UPC con cero inicial.
- Normalización de códigos: los códigos de categoría y subcategoría se comparan sin distinguir mayúsculas de minúsculas (`a` y `A` son el mismo código) y se guardan en mayúsculas.
- Registrar la decisión tomada con estos casos en "Supuestos y decisiones" del README.

## Autenticación y roles (HU-03, HU-04)

- `GET /auth/login?username=@username&password=@password` devuelve `{ accessToken }`: JWT HS256 que incluye el rol y NO expira (sin `expiresIn`; no copiar `JWT_EXPIRES_IN` del `.env.example`).
- El Front envía el `JWT_SECRET` en el header `X-Jwt-Secret` en TODAS las peticiones, incluido el login. La API firma y valida con el secreto recibido en el request. El secreto vive en el Front, en `web/src/config/environment.ts` (debe coincidir con `JWT_SECRET` de la API).
- Sin Passport: un `JwtAuthGuard` propio (global) lee el secreto del header `X-Jwt-Secret` de cada request, toma el token de `Authorization: Bearer` (GET) o de `body.token` (POST, PUT/PATCH), lo verifica con `jsonwebtoken` (HS256) y deja `{ sub, role }` en `request.user`. El login firma con `jsonwebtoken` y el secreto recibido, no con `@nestjs/jwt`, que está pensado para un secreto fijo del módulo.
- `RolesGuard` con decorador `@Roles()`. admin: consultar, crear, editar, eliminar. manager: solo GET.
- Respuestas: 401 sin token o token inválido; 401 en login distinguiendo "usuario no existe" de "contraseña incorrecta"; 403 si un manager intenta crear, editar o eliminar; 404 id inexistente; 400 validación; 409 `UpcCode` duplicado.
- Los permisos se aplican en la API, no solo en el Front. CORS abierto a cualquier origen.
- Front: token en `localStorage`, pantalla de login, logout que descarta el token y vuelve a `/login`. Un guard de rutas en cliente redirige si no hay sesión. Evitar desajustes de hidratación leyendo `localStorage` dentro de `useEffect`.

## Endpoints

| Método | Ruta | Token | Rol |
|---|---|---|---|
| GET | `/auth/login?username=&password=` | No | — |
| GET | `/products` | Sí | admin, manager |
| GET | `/products/:id` | Sí | admin, manager |
| POST | `/products` | Sí | admin |
| PUT / PATCH | `/products/:id` | Sí | admin |
| GET | `/products/:id/delete` | Sí | admin |
| GET | `/categories` | Sí | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| POST | `/load` | No | — |
| GET | `/health` | No | — |

El borrado es un GET porque se usa desde un enlace de la tabla.

## Reglas de negocio y validación

- `upcCode`, `categoryCode` y `subCategoryCode` son obligatorios al crear y al editar; se validan en el Front y en la API (400).
- `upcCode` es único en todo el catálogo; el Front baja el listado completo y revisa el duplicado antes de enviar el formulario.
- La SubCategoría debe pertenecer a la Categoría indicada.
- Crear y editar envían también `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy`, tal como el usuario los ve en pantalla.
- Un error inesperado devuelve el mensaje técnico completo, incluido el detalle (filtro global de excepciones).
- Front: tabla con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación; detalle; formulario crear/editar dentro de una modal, en la misma página del listado (y desde el detalle), sin rutas propias; borrado con confirmación; confirmación y listado actualizado tras guardar. El manager no ve crear, editar ni eliminar.

## Extras (obligatorios en este proyecto, ver regla de terminado)

- HU-E1: pruebas unitarias con Jest, comando documentado. Cubren campos obligatorios, UPC único, login y permisos por rol.
- HU-E2: `GET /health` con estado de la API y de la conexión a la base de datos (`@nestjs/terminus`); usado como healthcheck en docker-compose.
- HU-E3: selección dependiente Categoría → SubCategoría: al cambiar la Categoría se recargan las SubCategorías y se limpia la selección anterior.

## Docker

- `docker-compose.yml` parte del entregado (`db` postgres:16-alpine) y añade `api`, `load` y `web`; no hay Adminer. Todos los servicios viven en el compose y arrancan en este orden: `db` → `api` → `load` (la carga inicial) → `web`. Cada uno declara con `depends_on` que su antecesor esté listo: `api` espera a `db` y `load` espera a `api` con `condition: service_healthy`; `web` espera a que `load` termine bien con `condition: service_completed_successfully`, porque `load` es una tarea que termina y no un servidor, así que no puede estar "healthy". Db, api y web llevan `healthcheck`; los servicios que quedan en marcha, `restart: unless-stopped`, y `load`, `restart: "no"`.
- Los Dockerfile (`api/Dockerfile` y `web/Dockerfile`) son multi-stage: primero la etapa `build` (instala con pnpm y compila) y después la etapa `server`, que solo lleva lo que se ejecuta (`dist` y las dependencias de producción en la API; el servidor `standalone` en el Front) y corre con el usuario `node`, sin root. Node 22 en las dos.
- Dentro de la red de Docker la API usa el host `db` en `DATABASE_URL`; el `.env` local usa `localhost`.
- La configuración del Front (`apiUrl` y `jwtSecret`) está escrita en `web/src/config/environment.ts`, no en un `.env`: el Dockerfile de `web/` no necesita build args. `apiUrl` apunta a `http://localhost:3000` (lo llama el navegador).
- El CSV se monta de solo lectura en `/data` solo en `load`. `migration:run` se ejecuta siempre antes de arrancar la API (el `CMD` del Dockerfile de la API lo hace con el CLI de TypeORM sobre `dist`, sin `ts-node`; nunca `synchronize`). La carga inicial ya no es un paso manual: la hace el servicio `load` con la misma imagen de la API (`node dist/cli/load.js`) y, por ser idempotente, correrla otra vez no duplica nada.
- Cada app lleva `.dockerignore` (`node_modules`, `dist`, `.next`, `.env`).

## Arquitectura del backend

- Responsabilidad por capa:
  - Controlador: define rutas y verbos, valida DTOs (`ValidationPipe`), declara roles (`@Roles()`), documenta con Swagger y delega al servicio. Sin lógica de negocio ni acceso a datos.
  - Servicio: toda la lógica de negocio (unicidad, pertenencia subcategoría-categoría, 404, 409, orquestación de la carga). No conoce HTTP.
  - Repositorio: consultas a la base de datos (el `JOIN` del listado, búsquedas por clave). Sin reglas de negocio.
- Roles: enum `Role`, decorador `@Roles(...roles)` y `RolesGuard` global (con `Reflector`) que se ejecuta después de `JwtAuthGuard`. Las rutas sin `@Roles()` solo exigen estar autenticado. `@Public()` marca las rutas sin token (login, `/load`, `/health`).
- Mapeo entidad → DTO: siempre con `plainToInstance(Dto, origen, TO_DTO_OPTIONS)` (`common/utils/to-dto-options.ts`, con `excludeExtraneousValues: true`) y decoradores `@Expose()` / `@Transform()` en el propio DTO. Está prohibido escribir funciones de mapeo manuales (`toXxxDto`) o `.map(x => ({ ... }))` en los servicios; si hace falta un cálculo (formato de fecha, relleno de UPC, un campo anidado), va en un `@Transform` del DTO, que lee el valor original con `obj` porque `value` ya viene convertido por el tipo. Todo DTO de salida declara cada propiedad con `@Expose()`, de modo que lo que no se declara no sale. Lo aplica ESLint (`no-restricted-syntax` en `src/**/*.service.ts`); la carga (`src/load`) queda exenta porque sus `.map` construyen valores de inserción y el resumen, no DTOs de salida.
- Respuesta estándar: un `ResponseInterceptor` global envuelve toda respuesta exitosa en `{ status, data }` (`status` = código HTTP). Los errores usan `{ status, data: null, message, detail? }`. La envoltura es para los endpoints que se consumen. Excepciones, marcadas con `@SkipEnvelope()`: `GET /auth/login`, que devuelve `{ accessToken }` directo como pide HU-03, y `GET /health`, que no se consume (lo leen herramientas de monitoreo y el healthcheck de Docker, que solo miran el código HTTP) y devuelve el formato nativo de Terminus, también en su 503 (un filtro propio de la ruta, `HealthExceptionFilter`, deja pasar ese cuerpo en lugar de la envoltura de error).
- Filtro global de excepciones (`AllExceptionsFilter`, `@Catch()` sin argumentos) con tres ramas: `HttpException` (respeta su código y mensaje), `Error` (500 con mensaje técnico completo y detalle, HU-02.10) y un `else` final para cualquier otro valor lanzado (500 con "Error desconocido"). Se registran `unhandledRejection` y `uncaughtException` en `main.ts`. Ninguna excepción debe tumbar la API.
- Swagger (`@nestjs/swagger`) en `/api/docs`: cada endpoint lleva `@ApiTags`, `@ApiOperation` y `@ApiResponse` por cada código posible; los protegidos añaden `@ApiBearerAuth` y la cabecera `X-Jwt-Secret`; cada DTO documenta sus campos con `@ApiProperty`. Un endpoint no está terminado hasta que está documentado.
- Base de datos: `synchronize: false` siempre, en cualquier entorno. El esquema solo cambia con migraciones (`migration:generate`, `migration:run`, `migration:revert`), y `migration:run` se ejecuta siempre antes de arrancar la API.
- Tipado: TODO modelo de datos está tipado (entidades, DTOs, respuestas, payload del JWT, configuración, resumen de la carga). Sin `any`: `strict: true` y regla ESLint `@typescript-eslint/no-explicit-any` en error, con tipos de retorno explícitos.
- Tipos base: los patrones comunes de las entidades se declaran una sola vez y se extienden donde haga falta: `Identifiable { id }` (`subcategories`, `products`, `users`, `load_rejects`), `Coded { code }` (`categories`, `subcategories`) y `Auditable` (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`; hoy solo `products`). Cada uno es una interfaz en `common/interfaces/` (el contrato) más un mixin de TypeORM en `common/entities/entity-mixins.ts` (`WithId`, `WithCode`, `WithAudit`) que declara las columnas una sola vez; una interfaz no puede llevar decoradores y TypeScript solo permite herencia simple de clases, por eso se usan mixins que se componen sobre `RootEntity`: `class Product extends WithAudit(WithId(RootEntity)) {}`. `categories` usa `WithCode(RootEntity, { primary: true })` y no `WithId`, porque su llave primaria es `code`.

## Rendimiento y complejidad

Criterio: cada acceso por clave debe ser O(1) (o O(log n) cuando solo un índice B-tree lo permita). Un recorrido O(n) se acepta únicamente cuando el requisito lo impone, como listar todos los productos (`GET /products` y su tabla), y entonces se hace una sola vez y sin trabajo adicional por elemento.

- BD:
  - Búsquedas por clave sobre PK o `UNIQUE` (`products.id`, `products.upc_code`, `users.username`, `categories.code`, `subcategories(category_code, code)`): nunca `LIKE` ni escaneos secuenciales. Indexar toda FK (`subcategory`, `category_code`).
  - `upc_code` como `BIGINT` (comparación de enteros, índice más compacto que texto).
  - Verificar con `EXPLAIN` que no hay `Seq Scan` en las consultas por clave.
  - Carga: inserción por lotes (`INSERT ... ON CONFLICT` multi-fila, o `COPY`), nunca una consulta por fila; resolver categorías y subcategorías con `Map` en memoria, no con un `SELECT` por fila.
- API:
  - Un solo `JOIN` para el listado (producto + subcategoría + categoría); prohibido el N+1.
  - Validar "la SubCategoría pertenece a la Categoría" con una consulta por la llave `UNIQUE(category_code, code)`, no filtrando listas en memoria.
  - Unicidad de `upcCode` delegada al índice `UNIQUE` (capturar el error de violación y responder 409), en lugar de un `SELECT` previo más un `INSERT`.
  - Guards y roles: tabla de permisos por rol en un `Map`/`Set`, consulta O(1) por request. Sin iteraciones sobre listas de usuarios o roles.
- UI:
  - Detección de `upcCode` duplicado (HU-02.5): construir una sola vez un `Set` con los UPC del listado completo y consultar con `set.has(...)`; no usar `Array.some/find` en cada pulsación.
  - Mantener los productos indexados por `id` en un `Map` para detalle, edición y borrado; sin `find` sobre el arreglo.
  - Subcategorías agrupadas por categoría en un `Map<categoryCode, SubCategory[]>`, calculado una vez (HU-E3).
  - Evitar recálculos por render: `useMemo` para derivados y claves estables (`key={product.id}`) en las listas.
- No sacrificar legibilidad por micro-optimizaciones: la prioridad es elegir la estructura correcta, no reescribir lo que ya es simple.

## Spec Driven Development

- Antes de implementar, escribir el caso de uso y su test a partir de los criterios de aceptación de HU-01 a HU-04 y HU-E1 a HU-E3. El código se adapta al test, no al revés.
- Orden de trabajo: especificación → test que falla → implementación mínima → refactor → commit.
- Un spec por clase: los casos de uso de una acción nueva (crear, editar, eliminar…) se añaden al spec que ya existe del servicio, del controlador o de la prueba con base real, no a un archivo nuevo por acción (`products-write.*` fue un error). Los DTOs con reglas propias tienen su spec, uno por DTO.
- Mantener las especificaciones en `specs/` (un archivo por historia) con los criterios Dado / Cuando / Entonces.

## Commits y documentación

- Conventional Commits, un commit por tarea terminada, con mensaje claro. Nunca un único commit con todo el código. Ejemplos: `feat(auth): agregar login con JWT HS256`, `feat(products): crear endpoint POST /products con validación de campos obligatorios`, `fix(front): mostrar error cuando el UpcCode ya existe`.
- `ia/` es obligatoria: `README.md` con herramientas y uso, `prompts/` con los prompts, `planes/` con planes o diseños; indicar qué se aceptó, modificó y descartó de lo generado por la IA, y por qué.
- Decisiones que deben quedar escritas en "Supuestos y decisiones" del README:
  - Sin paginación: los endpoints de listado (`GET /products`, `GET /categories`, subcategorías) devuelven la colección completa. El PDF pide listar "todos los productos" (sección 9 y HU-02.1) y que el Front obtenga "el listado completo" para detectar UPC duplicados (HU-02.5); paginar cambiaría la forma de la respuesta (arreglo vs `{ data, meta }`) y devolvería menos filas por defecto, lo que podría leerse como perder registros del CSV (HU-01.3). Con 120 filas el costo es despreciable. Si el catálogo creciera, se añadiría paginación opcional.
  - Eliminar con `GET /products/:id/delete`: lo exige el PDF (se usa desde un enlace de la tabla), pero un GET con efectos secundarios es poco seguro, porque un navegador, una vista previa de enlaces o un rastreador pueden ejecutarlo sin querer. El borrado es físico (la fila desaparece y su `upcCode` queda libre), solo para el admin, y al no tener body el token va en `Authorization`.
- El README del proyecto incluye: pasos para levantar base de datos, API y Front; cómo ejecutar la carga; variables de entorno (con `.env` en el repo); credenciales de prueba y un ejemplo de login; sección breve "Supuestos y decisiones".

## Definición de terminado

- Se cumplen TODOS los criterios de aceptación de HU-01 a HU-04 y de los extras HU-E1 a HU-E3.
- `docker compose up -d --build` levanta db, api y web en estado healthy sin configuración adicional.
- Pruebas Jest en verde, README y `ia/` completos, historial de commits incremental, repo público.
