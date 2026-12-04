# Plan de implementación · Parte 1: Backend (`api/`)

Generado por la IA a partir de `CLAUDE.md` y ajustado con las observaciones del autor. Es la primera parte de un plan dividido; el Front, Docker y el cierre se planifican en partes posteriores. Cada tarea es un commit (Conventional Commits, sin firma de IA) y sigue Spec Driven Development: especificación en `specs/` → test que falla → implementación mínima → refactor → commit. Ningún commit se ejecuta sin la aprobación del autor.

## Alcance

Historias cubiertas: HU-01 (modelo y carga), HU-02 (API de productos), HU-03 (autenticación), HU-04 (permisos del manager) y los extras de API: HU-E1 (pruebas Jest) y HU-E2 (`/health`).

## Dependencias

- Runtime: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/passport`, `passport`, `passport-jwt`, `jsonwebtoken`, `class-validator`, `class-transformer`, `@nestjs/swagger`, `@nestjs/terminus`.
- Desarrollo: `jest`, `ts-jest`, `@nestjs/testing`, `supertest`, tipos correspondientes.
- ORM decidido: TypeORM.

## Convenciones transversales

### Responsabilidad por capa
| Capa | Hace | No hace |
|---|---|---|
| Controlador | Define rutas y verbos, valida DTOs (`ValidationPipe`), declara roles (`@Roles()`), documenta con Swagger y **delega** al servicio | Lógica de negocio, acceso a datos, reglas de validación de dominio |
| Servicio | Toda la lógica de negocio: unicidad, pertenencia subcategoría-categoría, 404, 409, orquestación de la carga | Conocer HTTP (`Request`/`Response`) |
| Repositorio | Consultas a la base de datos (el `JOIN` del listado, búsquedas por clave) | Reglas de negocio |

### Respuesta estándar
- Un `ResponseInterceptor` global envuelve todas las respuestas exitosas en `{ status, data }`, donde `status` es el código HTTP.
- Los errores usan la misma envoltura: `{ status, data: null, message, detail? }`.
- Se excluye la documentación de Swagger.
- Excepción: `GET /auth/login` no se envuelve y devuelve `{ accessToken }` directo, como pide HU-03 y como es habitual en las APIs de autenticación. Se marca con un decorador `@SkipEnvelope()` (metadato leído por el interceptor con `Reflector`). Sus errores 401 sí usan la envoltura de error estándar.

### Filtro global de excepciones (`AllExceptionsFilter`)
Atrapa todo (`@Catch()` sin argumentos) y decide por rama, de modo que ninguna excepción tumbe la API:
1. `HttpException`: respeta su código y mensaje (400, 401, 403, 404, 409).
2. `Error` (error inesperado): 500 con el mensaje técnico completo y su detalle, como pide HU-02.10.
3. `else` (se lanzó algo que no es un `Error`, como un string, `null` u otro valor): 500 con el mensaje genérico `"Error desconocido"`.

Además se registran `unhandledRejection` y `uncaughtException` en `main.ts` para dejar el error en el log antes de que Docker reinicie el proceso.

### Swagger
- `@nestjs/swagger` montado en `/api/docs`.
- Cada endpoint lleva `@ApiTags`, `@ApiOperation` y `@ApiResponse` por cada código posible; los protegidos añaden `@ApiBearerAuth` y la cabecera `X-Jwt-Secret` (`@ApiHeader`).
- Cada DTO documenta sus campos con `@ApiProperty`; un decorador `@ApiEnvelope(Dto)` describe la respuesta envuelta en `{ status, data }`.
- Criterio de aceptación de cada tarea de endpoint: queda documentado en Swagger.

### Tipado de modelos de datos
Regla: TODO modelo de datos está tipado (entidades, DTOs, respuestas, payload del JWT, configuración, resumen de la carga). Sin `any`, ni implícito ni explícito.

- `tsconfig` con `strict: true`; ESLint con `@typescript-eslint/no-explicit-any` en error; tipos de retorno explícitos en servicios y repositorios.
- Patrones en común detectados entre las entidades y su tratamiento:

| Patrón | Entidades | Tipo base |
|---|---|---|
| Clave numérica `id` | `subcategories`, `products`, `users`, `load_rejects` | `Identifiable { id: number }` |
| Campo `code` de negocio | `categories`, `subcategories` | `Coded { code: string }` |
| Auditoría de origen (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`) | `products` hoy; extensible a otras entidades | `Auditable` |

- Cada tipo base tiene dos piezas: la **interfaz** (`common/interfaces/`) que define el contrato y un **mixin** de TypeORM (`common/entities/entity-mixins.ts`: `WithId`, `WithCode`, `WithAudit`) que declara sus columnas una sola vez. Se usan mixins y no clases abstractas porque TypeScript solo permite herencia simple y una entidad puede necesitar varios patrones (`Product` es `WithAudit(WithId(RootEntity))`). `categories` usa `WithCode(RootEntity, { primary: true })` y no `WithId`: su llave primaria es `code`.
- Tipos compartidos fuera de las entidades: `ApiResponse<T>` (`{ status: number; data: T }`), `ApiErrorResponse`, `Role`, `JwtPayload` (`{ sub: number; role: Role }`), `LoadSummary`, `RejectedRow` y `ClassifiedRow` (unión discriminada: válida, normalizada o rechazada).
- DTOs: `CreateProductDto`, `UpdateProductDto` (derivado con `PartialType`) y `ProductResponseDto`, con la forma de salida separada de la entidad.
- Configuración tipada: variables de entorno validadas y expuestas como un tipo `Env`.

### Base de datos
- `synchronize: false` siempre, en cualquier entorno. El esquema solo cambia mediante migraciones.
- Scripts de `package.json`: `migration:generate`, `migration:run` y `migration:revert`, apoyados en `database/data-source.ts`.
- `migration:run` se ejecuta siempre antes de arrancar la API (y en el arranque del contenedor), nunca de forma implícita por el ORM.

## Estructura de `api/src`

```
api/src/
├── main.ts                       # ValidationPipe, CORS abierto, Swagger, handlers de proceso, puerto 3000
├── config/                       # variables de entorno
├── common/
│   ├── interfaces/               # Identifiable, Coded, Auditable, ApiResponse, JwtPayload
│   ├── entities/                 # mixins de TypeORM (WithId, WithCode, WithAudit) que implementan las interfaces
│   ├── filters/all-exceptions.filter.ts
│   ├── interceptors/response.interceptor.ts
│   ├── decorators/skip-envelope.decorator.ts
│   ├── swagger/api-envelope.decorator.ts
│   └── utils/                    # fechas ISO UTC, formato UPC de 12 dígitos
├── database/
│   ├── entities/                 # category, subcategory, product, user, load-reject
│   ├── migrations/
│   └── data-source.ts            # CLI de TypeORM y aplicación
├── auth/
│   ├── enums/role.enum.ts        # Role.ADMIN, Role.MANAGER
│   ├── decorators/roles.decorator.ts   # @Roles(...roles)
│   ├── decorators/public.decorator.ts  # @Public()
│   ├── guards/jwt-auth.guard.ts
│   ├── guards/roles.guard.ts
│   ├── strategies/jwt.strategy.ts
│   ├── auth.controller.ts, auth.service.ts, dto/
├── catalog/                      # controller, service, repository
├── products/                     # controller, service, repository, dto
├── load/                         # service, comando CLI, controller de POST /load
└── health/
```

## Modelo de datos

| Tabla | Columnas clave | Restricciones e índices |
|---|---|---|
| `categories` | `code` PK, `name` | PK |
| `subcategories` | `id` PK, `code`, `category_code` FK | `UNIQUE(category_code, code)`, índice en FK |
| `products` | `id` PK, `upc_code BIGINT`, `upc_description`, `subcategory_id` FK, `date_added`, `updated_date` (`timestamptz`), `added_by`, `modified_by` | `UNIQUE(upc_code)`, índice en FK |
| `users` | `id` PK, `username`, `password` (legible, por requisito), `role` | `UNIQUE(username)` |
| `load_rejects` | `id` PK, `row_number`, `raw_line`, `reason` | índice en `row_number` |

## Datos del CSV y tratamiento acordado

Análisis con un parser que respeta comillas (120 filas de datos). La carga debe comunicar qué se hizo y capturar los errores para mostrarlos a quien ejecuta el proceso.

| Línea | Hallazgo | Tratamiento |
|---|---|---|
| 3 y 17 | Fila idéntica (`Id` 2) | Se carga una; la otra va a `load_rejects` (duplicado exacto) |
| 10 y 11 | Mismo `UpcCode`, distinto producto | Se carga la primera; la segunda a `load_rejects` (UPC repetido) |
| 32 | `UpcCode` de 11 dígitos | `load_rejects` (no se adivina el dígito faltante) |
| 39 | `UpcCode` `4.24E+11` | `load_rejects` (se perdió información) |
| 45 | `UpcCode` con letra O | `load_rejects` (no se adivina la corrección) |
| 54 | `UpcCode` con espacios | Se normaliza con `trim` y se carga |
| 116 | Coma sin comillas, 10 columnas | Se une el exceso a la descripción solo si el resto cuadra; si no, a `load_rejects` |
| 76 | Descripción vacía | Se carga si el modelo la permite |
| 86, 91 | Categoría o subcategoría vacías | `load_rejects` (son obligatorias) |
| 81 | `LAC-LEC` bajo `BEB` | `load_rejects` (subcategoría inconsistente con su categoría) |
| 106 | Fecha `15/03/2026 10:00` | Se normaliza a ISO UTC suponiendo UTC, y se anota |
| 101 | `DateAdded` `2026-02-30T10:00:00Z`: el 30 de febrero no existe | `load_rejects` (no hay corrección inequívoca). Hallazgo al implementar el clasificador |
| 62 | Categoría `lac` y subcategoría `lac-yog` en minúsculas | Se pasan a mayúsculas (`LAC`, `LAC-YOG`), códigos que ya existen. Hallazgo posterior al análisis inicial |
| 59 y 96 | `Id` de origen repetido, productos distintos | Sin efecto: el `Id` de origen no es clave |

Invariante del resumen: `productos cargados + filas rechazadas = 120`. El resumen que devuelve la carga lista cada fila normalizada y cada fila rechazada con su línea y su motivo, para que quien ejecuta el proceso vea exactamente qué pasó. Estas decisiones quedan en "Supuestos y decisiones" del README.

## Tareas

Cada tarea indica primero los tests (SDD) y luego la implementación. Toda tarea de endpoint incluye su documentación Swagger y mantiene la lógica de negocio en el servicio.

### B1 · Entorno y esqueleto
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| `.nvmrc` (`22`), pnpm con corepack, `.env` (Postgres, `JWT_SECRET`, sin `JWT_EXPIRES_IN`) | `node -v` y `pnpm -v` correctos | `chore: configurar entorno (node 22, pnpm, variables)` |
| Nest en `api/` con `engines`, `ValidationPipe` global, CORS abierto, puerto 3000, módulo de configuración | La app arranca y responde | `chore(api): crear esqueleto de NestJS` |
| `ResponseInterceptor` con la estructura `{ status, data }` | Test: una respuesta exitosa sale envuelta; el código HTTP coincide con `status`; una ruta con `@SkipEnvelope()` devuelve el cuerpo sin envolver | `feat(api): estandarizar respuestas con status y data` |
| Tipado estricto: `strict: true`, regla ESLint contra `any` e interfaces compartidas (`ApiResponse<T>`, `JwtPayload`, `Role`) | `pnpm build` y `pnpm lint` pasan; un `any` explícito hace fallar el lint | `chore(api): habilitar tipado estricto e interfaces compartidas` |
| `AllExceptionsFilter` con las tres ramas (`HttpException`, `Error`, `else` → "Error desconocido") y handlers de proceso | Tests: una `HttpException` conserva su código; un `Error` devuelve mensaje y detalle; un valor lanzado que no es `Error` devuelve 500 "Error desconocido" y la API sigue viva | `feat(api): manejar errores de forma global sin tumbar la API` |
| Swagger en `/api/docs` y decorador `@ApiEnvelope` | `/api/docs` carga; la envoltura aparece en el esquema | `feat(api): documentar la API con swagger` |
| `specs/` con HU-01…HU-04 y HU-E1/E2 en formato Dado / Cuando / Entonces | Revisión manual | `docs(specs): agregar especificaciones del backend` |

### B2 · Modelo de datos (HU-01)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| Conexión con `synchronize: false` y `data-source.ts`; scripts `migration:generate`, `migration:run`, `migration:revert` | Con una base vacía, la app no crea tablas por sí sola | `chore(db): configurar TypeORM con migraciones` |
| Interfaces base (`Identifiable`, `Coded`, `Auditable`) y sus mixins de TypeORM | Test de tipos: las entidades que extienden la base exponen las columnas esperadas | `feat(db): agregar interfaces y entidades base` |
| Entidades (extendiendo las bases), índices y migración inicial | `migration:run` sobre una base vacía crea el esquema; relaciones respetadas; `migration:revert` lo deshace | `feat(db): crear modelo de datos y migración inicial` |

### B3 · Carga inicial (HU-01)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| Parser del CSV y clasificador de filas (válida, normalizada, rechazada con motivo) | Un test por hallazgo de la tabla del CSV | `feat(load): parsear y clasificar filas del CSV` |
| Carga por lotes e idempotente en el servicio: transacción, `ON CONFLICT`, `Map` de categorías y subcategorías, usuarios `admin` y `manager`, resumen detallado de filas normalizadas y rechazadas | Dos ejecuciones no duplican; cargados + rechazados = 120; usuarios existen | `feat(load): carga inicial idempotente con resumen detallado` |
| Comando `pnpm load` (muestra el resumen en consola) y `POST /load` sin token, ambos delegando al mismo servicio | El endpoint responde el resumen sin token | `feat(load): exponer comando y endpoint de carga` |

### B4 · Autenticación y roles (HU-03, HU-04)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| `GET /auth/login` con `X-Jwt-Secret`, `@Public()` y `@SkipEnvelope()`; la lógica de verificación y firma vive en `AuthService` (HS256, sin `expiresIn`, rol en el token) | Credenciales válidas devuelven `{ accessToken }` sin envoltura; usuario inexistente y contraseña incorrecta dan 401 con mensajes distintos; el token no tiene `exp` | `feat(auth): agregar login con JWT HS256` |
| Estrategia `passport-jwt` (`secretOrKeyProvider` desde `X-Jwt-Secret`; `jwtFromRequest` desde `Authorization: Bearer` o `body.token`); `validate()` devuelve `{ userId, role }` en `request.user`; `JwtAuthGuard` global y decorador `@Public()` para login, `/load` y `/health` | Sin token, token inválido o secreto distinto dan 401; token en el body es válido; las rutas `@Public()` no piden token | `feat(auth): validar token con passport-jwt` |
| **Roles**: enum `Role`, decorador `@Roles(...roles)` (metadato con `SetMetadata`) y `RolesGuard` (lee el metadato con `Reflector`, compara con `request.user.role` y lanza `ForbiddenException`); el guard se registra global tras `JwtAuthGuard`; sin `@Roles()` basta con estar autenticado; comparación con `Set`/`Map` en O(1) | Tests del guard: sin metadato deja pasar; rol permitido pasa; manager en una ruta `@Roles(Role.ADMIN)` recibe 403; sin `request.user` rechaza | `feat(auth): agregar guard y decorador de roles` |

### B5 · Catálogo y productos (HU-02, HU-04)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| `GET /categories` y `GET /categories/:categoryCode/subcategories` (controlador delgado, servicio, repositorio) | Devuelven las listas; requieren token; Swagger | `feat(catalog): consultar categorías y subcategorías` |
| `GET /products` (un solo `JOIN` en el repositorio) y `GET /products/:id` | 404 para id inexistente (lanzado por el servicio); fechas ISO UTC; `upcCode` con 12 dígitos; sin N+1; Swagger | `feat(products): listar y consultar productos` |
| `POST /products` y `PUT/PATCH /products/:id`: el controlador solo valida el DTO y declara `@Roles(Role.ADMIN)`; el servicio aplica pertenencia subcategoría-categoría y traduce la violación del índice `UNIQUE` en 409 | 400 sin `upcCode`, `categoryCode` o `subCategoryCode`; 409 con UPC duplicado; subcategoría ajena a la categoría rechazada; campos de auditoría guardados tal como llegan; manager recibe 403; Swagger | `feat(products): crear y editar productos con validación` |
| `GET /products/:id/delete` con `@Roles(Role.ADMIN)` | 404 si no existe; el producto desaparece; manager recibe 403; Swagger | `feat(products): eliminar producto` |

### B6 · Salud (HU-E2)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| `GET /health` con `@nestjs/terminus` (API y base de datos), `@Public()` | Estado correcto con base arriba; error si no hay conexión; Swagger | `feat(health): agregar endpoint /health` |

### B7 · Cierre del backend (HU-E1)
| Tarea | Tests / verificación | Commit propuesto |
|---|---|---|
| Revisión de cobertura Jest (campos obligatorios, UPC único, login, permisos por rol, filtro, interceptor) y comando documentado | `pnpm test` en verde | `test(api): completar pruebas de reglas de negocio` |
| Recorrido manual de cada criterio de aceptación del backend desde Swagger o `curl` | Checklist completo | sin commit salvo correcciones (`fix: ...`) |

## Pruebas Jest mínimas exigidas por HU-E1

- Campos obligatorios al crear y editar.
- UPC único (409).
- Login correcto, usuario inexistente y contraseña incorrecta.
- Permisos por rol (admin 2xx, manager 403 en escritura).

## Decisiones tomadas

1. ORM: TypeORM.
2. Filas sucias del CSV: se acepta la tabla propuesta; la carga debe comunicar lo hecho y capturar los errores para quien ejecuta el proceso.
3. Reinicio automático: `restart: unless-stopped` en Docker (parte posterior del plan), más los handlers de proceso del backend.
4. Todo modelo de datos tipado, con interfaces base reutilizadas por las entidades.
5. `GET /auth/login` queda fuera de la envoltura y devuelve `{ accessToken }` directo.
6. `GET /products` devuelve `{ status, data: [...] }`; la UI tolera la respuesta envuelta.
