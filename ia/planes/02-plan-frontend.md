# Plan de implementación · Parte 2: Front (`web/`)

Generado por la IA a partir de `CLAUDE.md`, las especificaciones del backend y las decisiones del autor. Segunda parte del plan dividido (la primera es [`01-plan-backend.md`](01-plan-backend.md), ya completada); Docker y el cierre general se planifican en una tercera parte. Cada tarea es un commit (Conventional Commits, sin firma de IA) y sigue Spec Driven Development: especificación → test que falla → implementación mínima → refactor → commit. Ningún commit se ejecuta sin la aprobación del autor.

## Alcance

Los criterios de aceptación que el backend dejó marcados como "solo de Front":

| Historia | Criterios de Front |
|---|---|
| HU-02 | 1 tabla con los campos pedidos · 4 validación de los tres campos obligatorios · 5 aviso de `upcCode` duplicado contra el listado completo · 6 listas de categoría y subcategoría · 7 formulario con los campos de auditoría, confirmación y listado actualizado · 8 confirmación antes de eliminar · 9 token en el body al crear y editar |
| HU-03 | 4 token en `localStorage` y envío del token y de `X-Jwt-Secret` en cada petición · 6 cerrar sesión · pantalla de login |
| HU-04 | 1 y 2 listado y detalle como manager · 3 sin opciones de crear, editar ni eliminar |
| HU-E3 | Al cambiar la categoría se recargan las subcategorías y se limpia la selección anterior |

**Requisito transversal (del autor):** toda petición al backend muestra un indicador de carga mientras espera la respuesta. Ver "Indicador de carga global".

**Segundo requisito transversal (del autor):** todo botón o enlace al que el usuario no tiene permiso se **oculta** (no se deshabilita). Ver "Permisos por rol".

**Tercer requisito transversal (del autor):** todo error o mensaje se muestra en un **toast**. Ver "Notificaciones".

## Decisiones tomadas

| Decisión | Resultado |
|---|---|
| Interfaz | **`react-bootstrap`** con Bootstrap 5, en lugar de Tailwind y componentes propios (decisión del autor: más rápido) |
| Formularios | `react-hook-form` con `zod` y `@hookform/resolvers` (aprobado) |
| Pruebas | Jest con Testing Library, como pide HU-E1 (aprobado) |
| Renderizado | SPA: todo en Client Components (`'use client'`), porque el token vive en `localStorage` (`CLAUDE.md`) |
| Paginación | Ninguna: el listado completo, como el PDF y la decisión 6 del backend |
| Respuestas | El Front tolera `{ status, data }` y también el cuerpo directo (decisión 8) |
| Puerto | 3001 |

## Dependencias (versiones fijadas desde el principio)

Aprendizaje del backend: `pnpm add` instala la última versión, que no siempre es la compatible. Se verificaron los `peerDependencies`.

| Paquete | Versión | Nota |
|---|---|---|
| `next`, `eslint-config-next` | `^16.5` | Node ≥ 20.9; React 19. Si el esqueleto diera problemas, la alternativa estable es `^15.5` |
| `react`, `react-dom` | `^19` | |
| `react-bootstrap`, `bootstrap` | `^2.10`, `^5.3` | `react-bootstrap` admite `react >= 16.14` |
| `react-hook-form` | `^7.92` | |
| `zod` | `^4.6` | |
| `@hookform/resolvers` | `^7` | Su peer admite `zod ^3.25 \|\| ^4` |
| `jest`, `jest-environment-jsdom` | `^30` | Misma línea que el backend |
| `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event` | `^16`, `^10`, `^14` | |
| `@testing-library/jest-dom` | **`^6`** | La 8.x es para Vitest: pide `vitest` como peer. Con Jest va la 6.x |

## Estructura de `web/`

```
web/
├── next.config.ts            # output: 'standalone'
├── eslint.config.mjs, .prettierrc, tsconfig.json, jest.config.mjs, jest.environment.mjs, jest.setup.ts
└── src/
    ├── app/                  # App Router; todas las páginas son Client Components
    │   ├── layout.tsx        # estilos de Bootstrap, AuthProvider, GlobalSpinner y ToastHost
    │   ├── page.tsx          # redirige a /products o /login
    │   ├── login/page.tsx
    │   └── products/
    │       ├── page.tsx      # tabla, con la modal de crear y editar
    │       └── [id]/page.tsx # detalle, con la modal de editar
    ├── api/                  # client.ts (fetch único), request-tracker.ts, errors.ts, auth.ts, types.ts; products.ts y catalog.ts llegan con su pantalla
    ├── config/               # environment.ts: objeto con apiUrl y jwtSecret escritos dentro
    ├── notifications/        # notification-store.ts
    ├── auth/                 # lógica sin interfaz: types, auth-context, session-storage, jwt, permissions
    ├── hooks/                # useAuth, usePermissions, useIsLoading, useNotifications…
    ├── components/           # cada componente en su carpeta: Nombre/Nombre.tsx, Nombre.spec.tsx e index.ts
    │   ├── AuthProvider/  AppNavbar/  Can/  GlobalSpinner/  LoginForm/
    │   ├── RedirectIfAuthenticated/  RequireAuth/  SessionLoading/  ToastHost/
    │   └── …                 # ProductsTable, ProductForm, DeleteProductModal, etc., con la misma forma
    ├── testing/              # ayudantes de las pruebas (fetch simulado, router simulado, sesiones de ejemplo)
    └── routes.ts
```

## Convenciones transversales

### Cliente HTTP único (`src/api/client.ts`)
- Base `environment.apiUrl`; secreto `environment.jwtSecret`, que se envía en `X-Jwt-Secret` en **todas** las peticiones, incluido el login. Los dos valores están escritos en `src/config/environment.ts` (un objeto con su interfaz), no en un `.env`; ESLint prohíbe `process.env` en el Front.
- Lecturas (`GET`): el token va en `Authorization: Bearer`. Eliminar es también un `GET` (`/products/:id/delete`), con `Authorization`.
- Escrituras (`POST`, `PUT`, `PATCH`): el token va en el body, en el campo `token`, como pide el PDF.
- **Respuestas tolerantes**: `request<T>(path, { method, query, body, auth })` devuelve el contenido de `data` cuando viene la envoltura `{ status, data }` (objeto, arreglo o `null`) y el cuerpo tal cual cuando no la hay, así que el login (`{ accessToken }`, con `auth: false`) y el resto pasan por el mismo cliente. Los parámetros de la URL se codifican con `URLSearchParams`.
- **Errores**: una clase `ApiError` con `status`, `message` y `detail`, construida con la envoltura de error `{ status, data: null, message, detail? }`. Un fallo de red es un `ApiError` de estado 0 ("No se pudo conectar con el servidor"). **El cliente no conoce la sesión**: la lee y reacciona a través de `configureClient({ getToken, onUnauthorized })`, que registra `AuthProvider` en F6. Ante un 401 en una ruta autenticada el cliente muestra el toast y llama a `onUnauthorized` (la sesión se descarta y se vuelve al login); el 401 del login (`auth: false`) y un fallo de red no la tocan. Todo error se notifica en un toast desde el propio cliente.
- Tipado estricto, sin `any`: la envoltura (`ApiSuccess<T>`, `ApiFailure`) está en `src/api/types.ts`; los DTOs y las funciones de cada endpoint (`auth.ts`, `products.ts`, `catalog.ts`) entran con su pantalla (F7 a F9). El cliente no valida la forma de `data`, solo la envoltura; el tipo `T` lo declara quien llama.

### Indicador de carga global (toda petición)
Un spinner por pantalla no garantiza que **toda** petición lo muestre: bastaría olvidarlo en una. Por eso se alimenta desde el único punto por el que pasan todas las peticiones:

- **`request-tracker`** (`src/api/request-tracker.ts`): un contador de peticiones en curso. El cliente HTTP lo incrementa antes de llamar a `fetch` y lo decrementa en un `finally`, de modo que baja también ante un error, un fallo de red o una cancelación. Con peticiones simultáneas el contador sube y baja, y el indicador se mantiene hasta que termina la última. Nunca baja de cero.
- **`useIsLoading()`**: lee el contador con `useSyncExternalStore`, de modo que cada componente se actualiza solo cuando el valor cambia.
- **`GlobalSpinner`** (`src/components/GlobalSpinner.tsx`): el `Spinner` de react-bootstrap sobre una capa a pantalla completa que **bloquea la interfaz** mientras hay peticiones, lo que además evita enviar dos veces un formulario o un borrado. Es accesible: `role="status"` y un texto "Cargando…" visible solo para lectores de pantalla. Se monta una sola vez en el `layout`.
- **Se muestra de inmediato**, sin retardo, como pide "toda petición". Contrapartida: con una API local puede parpadear en las respuestas muy rápidas. Si molestara, se añadiría un retardo mínimo configurable, pero entonces las peticiones muy rápidas no lo mostrarían.
- **Candado**: una regla de ESLint (`no-restricted-globals`) prohíbe usar `fetch` fuera de `src/api/client.ts`, igual que en el backend se prohíbe el mapeo manual. Una prueba recorre todas las funciones de la API (login, listar, consultar, crear, editar, eliminar y las dos del catálogo) y comprueba que cada una activa el indicador mientras espera y lo apaga al terminar, con éxito o con error.

### Sesión
- `localStorage`, con una única clave que guarda `{ token, username, role }`. El rol se lee del payload del JWT (se decodifica, sin verificarlo: solo sirve para decidir qué se muestra, y **la API es la que impone los permisos**). El `username` es el que se escribió en el login, porque el token solo lleva `sub` y `role`.
- `AuthProvider` (montado en el `layout`) lee `localStorage` dentro de un `useEffect` y expone `status` (`loading`, `anonymous`, `authenticated`), `session`, `signIn({ token, username })` y `signOut()`, para evitar el desajuste de hidratación. Se registra en el cliente HTTP con `configureClient({ getToken, onUnauthorized })`: el token se lee de una referencia que `signIn` actualiza al instante, y un 401 descarta la sesión y lleva a `/login` (el toast ya lo mostró el cliente). `signIn` devuelve `false` y avisa si el token no lleva un rol válido; `signIn` y `signOut` muestran los toasts "Sesión iniciada" y "Sesión cerrada".
- El rol se lee del payload con `atob` y sin librerías (`src/auth/jwt.ts`, base64url y UTF-8). Al cargar la sesión guardada, el rol guardado debe coincidir con el del token; si no, se trata como sin sesión.
- Toda lectura de `localStorage` va dentro de `try/catch` (puede lanzar en navegación privada).
- `RequireAuth` envuelve las páginas protegidas y redirige a `/login` si no hay sesión. Crear y editar no tienen ruta propia (son una modal), así que el manager no puede llegar a ellas: el botón que las abre no existe para él (la API responde 403 de todos modos).

### Notificaciones (todo error o mensaje, en un toast)
Igual que el indicador de carga, se resuelve en un solo punto para que ninguna pantalla pueda olvidarlo:

- **Almacén de notificaciones** (`src/notifications/notification-store.ts`): un almacén externo (como el contador de peticiones) con `notify(...)` y `dismiss(...)`. Al no depender de un contexto de React, lo puede llamar directamente el cliente HTTP. `useNotifications()` lo lee con `useSyncExternalStore`.
- **`ToastHost`** (`src/components/ToastHost.tsx`): `ToastContainer` y `CloseButton` de react-bootstrap con las clases `toast` de Bootstrap, montados **una sola vez** en el `layout`, en la esquina superior derecha. Variantes `success`, `danger` e `info`; `role="alert"` y `aria-live` asertivo para los errores y cortés para el resto (el componente `Toast` de react-bootstrap fija `assertive` en todos y no admite cambiarlo, por eso el toast se dibuja con las clases de Bootstrap); siempre se pueden cerrar con un botón. Todos se cierran solos a los 4 s, errores incluidos.
- **Qué se muestra, sin que la pantalla lo pida:**
  1. **Todo error de la API**, desde el cliente HTTP: el `message` de la envoltura de error, un 401 (usuario inexistente, contraseña incorrecta, token inválido) y un fallo de red ("No se pudo conectar con el servidor").
  2. **El detalle técnico** (`detail`) cuando la API lo envía (errores inesperados, HU-02.10), en un desplegable "Ver detalle técnico" dentro del propio toast, para que soporte lo identifique rápido.
  3. **Las confirmaciones**: inicio y cierre de sesión, producto creado, actualizado y eliminado (HU-02.7: "veo una confirmación con el listado actualizado").
  4. **Los errores inesperados del navegador** (`error` y `unhandledrejection`), con un aviso genérico.
  5. **Un formulario inválido**: un toast "Revisa los campos marcados" al intentar enviarlo.
- **Excepción deliberada, para que el autor la confirme**: el error de un campo concreto (por ejemplo "upcCode es obligatorio") sigue **también** junto al campo, porque un toast no puede señalar cuál es y la accesibilidad del formulario lo necesita. Aun así el envío fallido lanza el toast resumen.
- **Duración**: todos los toasts, errores incluidos, se cierran solos a los 4 s; todos se pueden cerrar antes. Como máximo hay 4 visibles, y un mensaje idéntico a uno ya visible no se duplica.
- **Candado**: una regla de ESLint prohíbe `alert(...)` y `window.alert(...)`, y una prueba recorre todas las funciones de la API comprobando que un error 4xx, un 5xx y un fallo de red muestran un toast con el mensaje.

### Permisos por rol (ocultar lo que no se puede hacer)
La regla se resuelve en un solo sitio, para que ninguna pantalla tenga que acordarse de aplicarla:

- **Tabla de permisos** (`src/auth/permissions.ts`): un `Map<Role, ReadonlySet<Action>>`, con `Action` = `view`, `create`, `edit` y `delete`. Refleja lo que impone la API (admin: las cuatro; manager: solo `view`), y la consulta es O(1).
- **`usePermissions()`**: devuelve `{ role, can(action) }` según el rol de la sesión. Sin sesión no se puede nada.
- **`<Can action="...">`**: envuelve cualquier botón, enlace o columna restringida y **no renderiza nada** si no hay permiso. Se oculta en lugar de deshabilitarse, como pide el autor. Los botones "Nuevo producto", "Editar" y "Eliminar" van siempre dentro de `<Can>`.
- **Rutas**: `RequireAuth` acepta una acción requerida (`<RequireAuth action="create">`); si una pantalla exigiera una acción, quien no la tiene va al listado (hoy ninguna lo exige: crear y editar son una modal). Es solo experiencia de usuario: **la API es la que impone los permisos** y responde 403.
- **La columna "Acciones" se queda para todos**, porque "Ver" lo puede hacer cualquier rol; para el manager desaparecen "Editar", "Eliminar" y el botón "Nuevo producto". Si una columna llegara a quedar sin ninguna acción permitida, desaparece entera para no dejar una columna vacía.
- **Candado**: una prueba recorre la tabla completa de acciones por cada rol y comprueba, con la interfaz real, que cada botón restringido existe para quien tiene permiso y no existe (no está solo oculto con estilos) para quien no lo tiene.

### Interfaz con react-bootstrap
`Navbar`, `Table` (responsive), `Form`, `Button`, `Modal` (confirmar eliminar), `Alert` y `Toast` (confirmaciones), `Spinner`. Los estados de carga, error y vacío se muestran siempre. Cada elemento que las pruebas necesiten lleva un nombre accesible (etiquetas y roles), no `data-testid`, salvo donde no haya alternativa.

### Formularios (`react-hook-form` + `zod`)
- El esquema de `zod` replica las reglas de la API: `upcCode` obligatorio de 12 dígitos (texto), `categoryCode` y `subCategoryCode` obligatorios, `upcDescription` opcional de hasta 255, fechas en UTC ISO sin milisegundos (validadas con calendario) y usuarios no vacíos de hasta 100.
- **`upcCode` duplicado (HU-02.5)**: el Front baja el listado completo una vez, lo guarda en un `Set<string>` y comprueba con `set.has(...)` antes de enviar; al editar se excluye el UPC del propio producto. La API sigue siendo la autoridad: un 409 se muestra como error del campo.
- **Campos de auditoría (HU-02.7)**: se muestran y viajan en el formulario, "tal como el usuario los ve". Al crear se rellenan con la fecha actual (UTC ISO sin milisegundos) y el usuario de la sesión; al editar se prellenan con los del producto, con `updatedDate` y `modifiedBy` actualizados.
- **Listas dependientes (HU-E3)**: las categorías se cargan una vez; al elegir una se piden sus subcategorías (`GET /categories/:code/subcategories`) y se limpia la subcategoría anterior. Un `Map<categoryCode, Subcategory[]>` guarda las ya pedidas, de modo que cada categoría se consulta una sola vez.

### Complejidad (`CLAUDE.md`)
`Set` de UPC para duplicados, `Map` por `id` para detalle, edición y borrado, `Map` de subcategorías por categoría, `useMemo` para lo derivado y `key={product.id}` estable en las listas. El recorrido único del listado completo es la excepción aceptada.

### Pruebas
- Las notificaciones se prueban con el almacén, el componente y, sobre todo, con cada función de la API (error 4xx, 5xx y fallo de red).
- Los permisos se prueban con una matriz (rol por acción) contra la interfaz real, no con una lista de casos sueltos.
- El indicador de carga se prueba en tres niveles: el contador, el componente y, sobre todo, cada función de la API.
- Jest con `next/jest` y el entorno `jsdom`, más Testing Library y `user-event`.
- `fetch` simulado con un ayudante tipado (sin `any` y sin una dependencia nueva): cada prueba declara qué responde cada ruta y comprueba las cabeceras y el cuerpo enviados. jsdom no trae `fetch`: hasta que una prueba lo simule, falla con "fetch no está simulado en esta prueba" y nunca sale a la red. Las respuestas se construyen con `Response` reales, que el entorno de pruebas expone.
- Un spec por módulo o componente: los casos de uso nuevos se añaden al spec existente, no a un archivo por acción (`CLAUDE.md`).

## Tareas

| # | Tarea | Tests / verificación | Commit propuesto |
|---|---|---|---|
| F0 | Especificaciones del Front en `specs/front/`, una por historia, con los criterios Dado / Cuando / Entonces de la tabla de alcance | Revisión manual | `docs(specs): agregar especificaciones del Front` |
| F1 | Esqueleto de Next.js en `web/` con pnpm, TypeScript estricto, `output: 'standalone'`, puerto 3001, `engines`, ESLint con las reglas del backend (sin `any`, tipos de retorno) y react-bootstrap; la configuración del Front va escrita en `src/config/environment.ts` (en F1 se había puesto en el `.env` de la raíz y se cambió en F7, ver decisión 73) | `pnpm build`, `pnpm lint` y `pnpm typecheck` pasan; la página raíz carga con los estilos de Bootstrap | `chore(web): crear esqueleto de Next.js con react-bootstrap` |
| F2 | Jest con `next/jest`, un entorno de pruebas propio que expone `Response`, `Request` y `Headers` (jsdom no los trae), Testing Library y `jest-dom` 6; `fetch` protegido por defecto y `localStorage` limpio entre pruebas | Una prueba de humo sobre un componente; el entorno: una prueba que no simula `fetch` falla con un mensaje claro, una simulación no pasa a la siguiente prueba y `localStorage` llega vacío a cada una; `pnpm test`, `lint`, `typecheck` y `build` en verde | `chore(web): configurar Jest y Testing Library` |
| F3 | Indicador de carga global: `request-tracker`, `useIsLoading` y `GlobalSpinner` montado en el `layout` | El contador sube y baja con peticiones simultáneas, baja ante un error y nunca es negativo; el spinner no se muestra con el contador en 0, aparece con `role="status"` y su texto accesible cuando hay peticiones en curso y desaparece al terminar la última | `feat(web): agregar indicador de carga global` |
| F4 | Notificaciones: almacén, `useNotifications` y `ToastHost` montado en el `layout`, con los avisos de errores inesperados del navegador | Se añade y se cierra una notificación; el máximo de 4 visibles; un mensaje idéntico no se duplica; auto-cierre a los 4 s para todos con reloj simulado; variantes y `role="alert"`; el detalle técnico en el desplegable; `error` y `unhandledrejection` muestran el aviso genérico | `feat(web): agregar notificaciones con toasts` |
| F5 | Cliente HTTP tipado y `ApiError`, conectado al indicador y a las notificaciones, con las reglas de ESLint que prohíben `fetch` fuera del cliente y `alert` | Cabeceras de lectura, escritura y login; `token` en el body (el de la sesión manda sobre uno que venga en el cuerpo); respuesta envuelta y directa; error con `message` y `detail`; un error sin envoltura o una respuesta que no es JSON tienen mensaje claro; 401 en ruta autenticada, en el login y otros estados; falta de `NEXT_PUBLIC_JWT_SECRET`; **el indicador está activo mientras la petición está pendiente y se apaga con éxito, con error de la API y con fallo de red; un 4xx, un 5xx y un fallo de red muestran un toast con el mensaje, y el detalle cuando existe**; un archivo de ejemplo con `fetch` o con `alert` falla el lint | `feat(web): agregar cliente HTTP tipado y manejo de errores` |
| F6 | Sesión y permisos: almacenamiento seguro, lectura del rol del JWT, `AuthProvider`, tabla de permisos, `usePermissions`, `<Can>` y `RequireAuth` con acción requerida | Persistencia entre recargas, `localStorage` que lanza o devuelve basura, rol guardado que el token no respalda, estado `loading` sin parpadeo del login, 401 que descarta la sesión (y el del login que no), redirección sin sesión, rol correcto, lectura del JWT en base64url y UTF-8; la matriz completa de acciones por rol: el admin ve las cuatro, el manager solo `view`, sin sesión no se puede nada; `<Can>` no renderiza el contenido sin permiso y sí con permiso; `RequireAuth` redirige al listado a quien no tiene la acción | `feat(web): agregar sesión, permisos por rol y guard de rutas` |
| F7 | Pantalla de login y cierre de sesión (HU-03.4 y 03.6) | Login válido guarda el token, muestra un toast de bienvenida y entra; los dos 401 muestran su mensaje **en un toast**; logout descarta el token, avisa con un toast y vuelve a `/login`; el login también muestra el indicador | `feat(web): agregar login y logout` |
| F8 | Tabla de productos y detalle (HU-02.1 y 02.2, HU-04.1 y 04.2) | Columnas pedidas; estados de carga, error (con "Reintentar") y vacío; un error de carga se muestra en un toast; el UPC con sus ceros y una descripción vacía con un guion; la columna "Acciones" solo con "Ver" (las acciones restringidas llegan con F9 y F10); detalle con los ocho datos; 404 con mensaje claro en un toast y sin datos; el manager ve lo mismo. Componentes `ProductsTable`, `ProductDetail` y `AuthenticatedPage` (guard, barra y título), cada uno en su carpeta | `feat(web): listar productos y ver detalle` |
| F9 | Formulario crear/editar **dentro de una modal** (sin rutas propias) con `react-hook-form` y `zod`, duplicados y listas dependientes (HU-02.4 a 02.7, 02.9 y 02.11, HU-E3); la abre "Nuevo producto" y "Editar" del listado, y "Editar" del detalle, dentro de `<Can>`; `PUT` al editar | Los tres obligatorios señalados junto al campo y con un toast "Revisa los campos marcados"; `upcCode` de 12 dígitos; fechas UTC con calendario; máximos; duplicado detectado con el `Set` antes de enviar (y el UPC propio no cuenta al editar) y el 409 como error del campo y como toast; cambiar la categoría recarga y limpia la subcategoría, cada categoría se pide una sola vez, una respuesta tardía no pisa a la actual; auditoría prellenada al crear y al editar; el cuerpo lleva todos los campos y el `token`; guardar cierra la modal, avisa y recarga; cancelar, la equis y Escape cierran sin enviar; pulsar fuera no cierra; "Guardar" no se repite mientras envía; el manager no tiene ninguno de los botones que abren la modal | `feat(web): crear y editar productos en una modal` |
| F10 | Eliminar con confirmación (HU-02.8), en el listado y en el detalle, y revisión de que **todo** botón restringido esté dentro de `<Can>` (HU-04.3), con una matriz de permisos recorrida desde la tabla | La confirmación dice "¿Eliminar el producto {UPC}? Esta acción no se puede deshacer."; "Cancelar", la equis y Escape cierran sin enviar nada y pulsar fuera no cierra; confirmar hace `GET /products/:id/delete` con el token en `Authorization` y sin cuerpo, avisa con "Producto eliminado" y el producto desaparece del listado (en el detalle se vuelve al listado); un 404 muestra el mensaje de la API y el listado se actualiza; cualquier otro error deja la confirmación abierta; no se puede confirmar dos veces mientras envía; **para cada rol de la tabla de permisos, "Nuevo producto", "Editar" y "Eliminar" existen en el listado y en el detalle solo si el rol puede la acción, y "Ver" y la columna "Acciones" están siempre** | `feat(web): eliminar productos con confirmación` |
| F11 | Umbrales de cobertura y recorrido de punta a punta en el navegador contra la API real | `pnpm test:cov` con umbrales; checklist manual de los criterios de Front con admin y manager, que incluye comprobar que el indicador de carga y los toasts aparecen donde corresponde | `test(web): fijar umbrales de cobertura` |

## Verificación final del Front

Recorrido en el navegador con la API y la base reales, con las dos cuentas: login, listado, detalle, crear, editar, duplicado, listas dependientes, eliminar, vista del manager y cierre de sesión. El resultado se anota en `ia/`.

## Puntos a confirmar

1. **Next.js 16 o 15.** Propongo la 16 (la última estable) y volver a la 15 solo si el esqueleto diera problemas.
2. **Campos de auditoría editables.** Propongo mostrarlos prellenados y dejarlos editables, validados como la API. La alternativa es mostrarlos de solo lectura.
3. **Formato de las fechas en pantalla.** Propongo mostrar el UTC ISO tal como lo devuelve la API, que es lo que el usuario ve y lo que se reenvía. La alternativa es una fecha local legible.
4. **Mocks de `fetch` propios** en lugar de MSW, para no añadir una dependencia.
6. **Errores de campo en el formulario**: además del toast, siguen también junto al campo (accesibilidad). Si prefieres solo el toast, se quita el mensaje del campo.
7. **Duración de los toasts**: 4 s las confirmaciones y 8 s los errores.
5. **El indicador aparece de inmediato**, sin retardo mínimo. Es lo que implica "toda petición", a costa de un posible parpadeo en las respuestas muy rápidas.
