# Catálogo de Productos UPC

Aplicación fullstack de gestión de productos por roles: API en **NestJS**, interfaz en **Next.js** (SPA) y base de datos **PostgreSQL 16**, todo orquestado con Docker Compose.

| Parte | Tecnología | Puerto |
|---|---|---|
| Base de datos | PostgreSQL 16 | 5432 |
| API (`api/`) | NestJS 11, TypeORM, JWT HS256 | 3000 |
| Interfaz (`web/`) | Next.js 16, React 19, react-bootstrap | 3001 |

## 1. Levantar el proyecto

Solo hace falta **Docker** con Compose. Desde esta carpeta:

```bash
docker compose up -d --build
docker compose ps -a
```

Un solo comando levanta los cuatro servicios, en este orden, y cada uno espera al anterior:

```
db  →  api  →  load (carga inicial)  →  web
```

| Servicio | Qué hace | Espera a |
|---|---|---|
| `db` | PostgreSQL con su volumen | — |
| `api` | Ejecuta las migraciones y arranca la API | `db` sana |
| `load` | Lee `data/productos.csv` y puebla la base; **termina** | `api` sana |
| `web` | Sirve la interfaz | `load` terminada con éxito |

`web` espera a que `load` **termine bien** y no a que esté "healthy": `load` es una tarea que acaba, no un servidor. Cuando `docker compose ps -a` muestra (sin `-a` no se ven los contenedores que ya terminaron, como `load`) `db`, `api` y `web` como `(healthy)` y `load` como `Exited (0)`, está listo:

- Interfaz: <http://localhost:3001>
- API: <http://localhost:3000> · documentación Swagger: <http://localhost:3000/api/docs> · salud: <http://localhost:3000/health>

Para empezar desde cero (borra los datos):

```bash
docker compose down -v
docker compose up -d --build
```

### Si algo no arranca en Windows

- **El puerto 5432 está ocupado.** Si tienes PostgreSQL instalado en Windows, su servicio puede arrancar solo y quedarse con el 5432. Detenlo, y para que no vuelva a hacerlo al reiniciar, ponlo en manual (consola de administrador):

  ```powershell
  Stop-Service postgresql-x64-17          # el nombre puede variar según tu versión
  Set-Service postgresql-x64-17 -StartupType Manual
  ```

- **El 3000 o el 3001 están ocupados.** Cierra lo que los use (`Get-NetTCPConnection -LocalPort 3000 -State Listen` muestra el proceso).

## 2. Carga inicial

La hace el servicio `load` automáticamente al levantar el proyecto: lee `data/productos.csv` (120 filas) y crea las categorías, las subcategorías, los productos y los dos usuarios de prueba. Para ver su resumen:

```bash
docker compose logs load
```

Resultado esperado: **5 categorías, 17 subcategorías, 111 productos y 9 filas rechazadas** (111 + 9 = 120), más 2 usuarios. El resumen detalla también las 4 filas que se normalizaron.

**Es idempotente**: ejecutarla otra vez no duplica nada (todo aparece como "ya existía"), y un producto editado desde la API nunca se pisa. Para repetirla a mano y ver el resumen:

```bash
docker start -a prueba-upc-load
```

Otras formas de ejecutarla:

- Sin Docker, con la base de datos levantada (`docker compose up -d db`): `cd api && pnpm install && pnpm load`.
- Opcional, sin token: `POST http://localhost:3000/load` ejecuta la misma carga.

## 3. Variables de entorno

El archivo **`.env` está en el repositorio a propósito**, para que se pueda levantar sin configurar nada.

| Variable | Valor | Para qué |
|---|---|---|
| `POSTGRES_DB` | `productos_upc` | Nombre de la base de datos |
| `POSTGRES_USER` | `prueba` | Usuario de la base de datos |
| `POSTGRES_PASSWORD` | `prueba123` | Contraseña de la base de datos |
| `DATABASE_URL` | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión de la API **fuera de Docker**. Dentro de Docker, el compose usa el host `db` |
| `API_PORT` | `3000` | Puerto de la API |
| `CSV_PATH` | `../data/productos.csv` | Archivo de la carga. En Docker es `/data/productos.csv` |
| `JWT_SECRET` | `upc-dev-secret-cambiar-en-produccion` | Secreto con el que se firma y valida el JWT |

El Front **no usa variables de entorno**: su configuración (la dirección de la API y el secreto) está escrita en `web/src/config/environment.ts`. Su `jwtSecret` debe coincidir con `JWT_SECRET`; si cambias uno, cambia el otro.

## 4. Credenciales de prueba y ejemplo de login

| Usuario | Contraseña | Rol | Puede |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | `admin` | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | `manager` | Solo consultar |

**En la interfaz:** abre <http://localhost:3001> e inicia sesión con cualquiera de los dos.

**Por la API.** Todas las peticiones llevan el header `X-Jwt-Secret` con el `JWT_SECRET`. El login es un `GET` y devuelve el token:

```bash
curl -H "X-Jwt-Secret: upc-dev-secret-cambiar-en-produccion" \
  "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"
```

```json
{ "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

Con el token se consulta el catálogo (en un `GET` va en `Authorization: Bearer`; al crear y editar va en el cuerpo, en el campo `token`):

```bash
curl -H "X-Jwt-Secret: upc-dev-secret-cambiar-en-produccion" \
     -H "Authorization: Bearer <accessToken>" \
     http://localhost:3000/products
```

En PowerShell (usa `curl.exe`, porque `curl` es un alias de otro comando):

```powershell
$secret = "upc-dev-secret-cambiar-en-produccion"
$token = (curl.exe -s -H "X-Jwt-Secret: $secret" "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!" | ConvertFrom-Json).accessToken
curl.exe -s -H "X-Jwt-Secret: $secret" -H "Authorization: Bearer $token" http://localhost:3000/products
```

### Endpoints

| Método | Ruta | Token | Rol |
|---|---|---|---|
| `GET` | `/auth/login?username=&password=` | No | — |
| `GET` | `/products` · `/products/:id` | Sí | admin, manager |
| `POST` | `/products` | Sí | admin |
| `PUT` / `PATCH` | `/products/:id` | Sí | admin |
| `GET` | `/products/:id/delete` | Sí | admin |
| `GET` | `/categories` · `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| `POST` | `/load` | No | — |
| `GET` | `/health` | No | — |

Las respuestas llevan la forma `{ "status": 200, "data": ... }` y los errores `{ "status", "data": null, "message", "detail"? }`. Excepciones: el login (devuelve `{ "accessToken" }`) y `/health`. La documentación completa de cada endpoint está en Swagger (`/api/docs`).

## 5. Desarrollo y pruebas

Requisitos: **Node 22** (`.nvmrc`) y **pnpm** 10. Para trabajar sin contenedores de la API y del Front, deja solo la base de datos en Docker:

```bash
docker compose up -d db

cd api && pnpm install && pnpm migration:run && pnpm load && pnpm start:dev     # API en :3000
cd web && pnpm install && pnpm dev                                              # Front en :3001
```

Pruebas y comprobaciones:

| Dónde | Comando | Qué ejecuta |
|---|---|---|
| `api/` | `pnpm test` | Pruebas unitarias con Jest (sin base de datos) |
| `api/` | `pnpm test:db` | Pruebas contra PostgreSQL (necesita la base levantada) |
| `api/` | `pnpm test:all` · `pnpm test:cov` | Todas, y con cobertura |
| `web/` | `pnpm test` · `pnpm test:cov` | Pruebas de pantallas y componentes, y con cobertura |
| `api/` y `web/` | `pnpm typecheck` · `pnpm lint` | Tipos y estilo |

## 6. Estructura

```
productos_goes/
├── api/                  # Backend NestJS (auth, products, catalog, load, health) y su Dockerfile
├── web/                  # Frontend Next.js (App Router, todo en el cliente) y su Dockerfile
├── data/productos.csv    # Datos de la carga inicial
├── specs/                # Especificaciones (Dado / Cuando / Entonces) que guiaron las pruebas
├── ia/                   # Documentación del uso de IA
├── docker-compose.yml    # db → api → load → web
└── .env                  # Variables de entorno (incluido a propósito)
```

## 7. Supuestos y decisiones

- **La carga aparta 9 filas del CSV en lugar de cargarlas todas.** El enunciado pide cargar las 120 filas tal como vienen, pero hay datos que no se pueden guardar sin inventarlos. Las 9 filas (UPC repetido o con 11 dígitos, en notación científica o con una letra; subcategoría bajo otra categoría; categoría o subcategoría vacía; fecha inexistente, el 30 de febrero; y un duplicado exacto) **no se pierden**: quedan en la tabla `load_rejects` con su línea, su contenido original y el motivo, y el resumen las lista.
- **Se normalizan 4 filas con corrección inequívoca:** UPC con espacios (se recorta), códigos en minúsculas (se pasan a mayúsculas), fecha `15/03/2026 10:00` (se interpreta como UTC) y una coma sin comillas en la descripción (se une a ella). Los códigos de categoría y subcategoría no distinguen mayúsculas de minúsculas.
- **El UPC se guarda como `BIGINT` y se muestra con 12 dígitos**, con ceros a la izquierda. Es único en todo el catálogo. Las fechas son UTC ISO 8601 sin milisegundos.
- **Sin paginación:** `GET /products` y los demás listados devuelven la colección completa. El enunciado pide listar "todos los productos" y que el Front baje el listado completo para detectar UPC duplicados; con 120 filas el costo es despreciable.
- **Eliminar es un `GET`** (`/products/:id/delete`), porque así lo exige el enunciado. Un `GET` con efectos secundarios es poco seguro (un navegador o una vista previa de enlaces podrían ejecutarlo), por eso solo lo permite el rol admin. El borrado es **físico**: el producto desaparece y su UPC queda libre. Al no tener cuerpo, el token va en `Authorization`.
- **Las contraseñas se guardan en texto legible**, no con hash, porque el enunciado exige poder consultarlas en la base de datos. Es un riesgo aceptado solo para esta prueba.
- **El secreto del JWT viaja desde el Front** en cada petición (`X-Jwt-Secret`), como pide el enunciado, así que queda en el código del navegador. Por eso está escrito en dos sitios (`JWT_SECRET` y `web/src/config/environment.ts`) y deben coincidir. El token no expira.
- **Los permisos los impone la API** (401 y 403). La interfaz solo oculta lo que el rol no puede hacer: los botones no existen en la página para el manager.
- **El Front es una SPA, no usa SSR ni SSG.** Todas las páginas son Client Components: el token vive en `localStorage`, que el servidor no puede leer, así que no hay datos con sesión que pre-renderizar. Next.js se usa para empaquetar y servir la aplicación (`output: 'standalone'`). La sesión se lee tras montar para evitar desajustes de hidratación, y mientras tanto se muestra un estado de carga en lugar del login.
- **La API valida la sesión con un guard propio, sin Passport.** `JwtAuthGuard` es global (`@Public()` exime el login, `/load` y `/health`): toma el secreto del header `X-Jwt-Secret` de cada petición, el token de `Authorization: Bearer` (o, si no viene, del campo `token` del cuerpo), lo verifica con `jsonwebtoken` aceptando solo HS256 y deja `{ sub, role }` en la petición. Passport y `@nestjs/jwt` están pensados para un secreto fijo configurado al arrancar, y aquí el secreto llega con cada petición. Después, `RolesGuard` y `@Roles()` aplican los permisos por rol.
- **Crear y editar son una ventana modal** sobre el listado (y "Editar" también en el detalle), no páginas aparte. El duplicado de UPC se detecta antes de enviar, con un `Set` construido a partir del listado completo; la API sigue siendo la autoridad (409).
- **Un error inesperado devuelve el mensaje técnico completo**, con su detalle, como pide el enunciado; la interfaz lo muestra en un desplegable del aviso.
- **La carga es idempotente por la clave única de cada tabla:** repetirla no duplica nada y nunca pisa un registro existente. Consecuencia: si borras un producto del CSV y repites la carga, volverá a crearse.
- **Todo aviso y todo error de la interfaz sale en un aviso emergente (toast)**, y toda petición muestra un indicador de carga.
