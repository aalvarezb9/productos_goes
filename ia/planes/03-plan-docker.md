# Plan 03 · Docker

Dockerización de todo el proyecto: base de datos, API, carga inicial y Front, con un solo comando (`docker compose up -d --build`). Sigue las reglas de `CLAUDE.md` (Node 22, pnpm, Dockerfile multi-stage, healthchecks, `depends_on` y reinicio automático).

## Servicios y orden de arranque

```
db  →  api  →  load (carga inicial)  →  web
```

| Servicio | Qué es | Espera a | Salud | Reinicio |
|---|---|---|---|---|
| `db` | `postgres:16-alpine`, volumen `pgdata`, puerto 5432 | nada | `pg_isready` | `unless-stopped` |
| `api` | NestJS: migra y arranca, puerto 3000 | `db` sana | `GET /health` | `unless-stopped` |
| `load` | tarea: lee el CSV y puebla la base; usa la imagen de la API con `node dist/cli/load.js` | `api` sana | — (termina) | `no` |
| `web` | Next.js `standalone`, puerto 3001 | `load` terminada bien | `GET /login` | `unless-stopped` |

- **`web` espera `service_completed_successfully` de `load`, no `service_healthy`.** `load` es una tarea que termina y un contenedor que ya salió no puede estar "healthy". Es su equivalente: si la carga falla, `web` no arranca.
- **No hay Adminer** ni el profile `tools`.
- **Puertos fijos y literales** (`5432:5432`, `3000:3000`, `3001:3001`): el Front llama a la API en `localhost:3000` desde el navegador (está escrito en `web/src/config/environment.ts`), así que el puerto de la API no puede variar.

## Imágenes

Dos Dockerfile multi-stage, primero la etapa `build` y después la etapa `server`.

- **`api/Dockerfile`**: `build` instala con pnpm (`--frozen-lockfile`, con la capa de dependencias separada del código para reutilizarla), compila con Nest y hace `pnpm prune --prod`. `server` copia solo `dist` y `node_modules` de producción y corre como `node`. El `CMD` ejecuta **siempre** las migraciones (`node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js`, sin `ts-node` ni `synchronize`) y después `exec node dist/main` para que la API reciba las señales de parada.
- **`web/Dockerfile`**: `build` instala y ejecuta `next build`; `server` copia `.next/standalone` y `.next/static` y corre `node server.js` como `node`. No hay build args: la configuración del Front está escrita en `environment.ts`.
- **`.dockerignore`** en cada app (`node_modules`, `dist`, `.next`, `.env`, cobertura…).
- Tamaños medidos: API 405 MB (base `node:22-alpine` 239 MB, 137 MB de dependencias de producción, 1,5 MB de código) y Front 289 MB. `typescript` y `ts-node` (unos 30 MB) quedan en la API porque pnpm los instala solos como dependencias opcionales de `typeorm`; no se tocó.

## Verificación (con Docker real)

1. **Desde una base vacía**, en un proyecto aparte (otro nombre, otros puertos y su propio volumen, para no tocar los datos de desarrollo): sale `Healthy` en `db` y `api`, `load` termina con salida 0 y `web` arranca; las marcas de tiempo confirman el orden. Resultado: 5 categorías, 17 subcategorías, 111 productos, 9 filas rechazadas, 2 usuarios y 1 migración; `/health`, `/login`, `/` y el login del admin responden 200; ambos servicios corren con el usuario `node`.
2. **Repetir la carga** no crea nada (0 creados, todo "ya existía").
3. **Sobre la base de desarrollo, en los puertos reales**: los tres puertos abren desde Windows por `localhost` y por `127.0.0.1`, y la carga no duplica nada. El autor borró un producto desde la interfaz de Docker, lo que prueba el recorrido completo.
4. **Reinicio automático**: se comprobó que Docker reinicia un proceso que termina por sí solo con la política `unless-stopped` (2 reinicios) y que los tres servicios la llevan. No se pudo forzar la caída del proceso real de la API desde fuera (el PID 1 ignora las señales sin manejador, y `docker kill` cuenta como parada manual).

## Windows

- Los tres puertos están fuera de los rangos que reserva Windows (Hyper-V/WSL).
- **El servicio `postgresql-x64-17` está parado pero con inicio automático**: tras reiniciar Windows arrancará solo y tomará el 5432, y entonces la base de datos de Docker no podrá publicar su puerto. Conviene ponerlo en manual (`Set-Service postgresql-x64-17 -StartupType Manual`, como administrador). No se cambió porque es un ajuste del sistema.

## Pendiente de esta parte

El `README.md` del proyecto (pasos, variables, credenciales, "Supuestos y decisiones", y la nota anterior de Windows) y el cierre de `ia/`.
