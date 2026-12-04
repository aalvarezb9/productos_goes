# 48 · Docker (compose y Dockerfiles)

## Prompts del autor

> Apruebo el commit. Sigamos con docker. En el docker-compose deben vivir todos los servicios involucrados. Lo primero debe ser la base de datos, luego el backend, luego el script de población, luego la UI; cada una verifica que su antecesor esté healthy (también agrega el depends_on). Elimina la sección de adminer porque no se necesita. Respecto a los Dockerfile, sigue las reglas y hazlo multi-stage, primero el build y luego los servidores (tanto para front como para back)

> Expone los puertos en los lugares correctos para windows: 5432, 3000 y 3001

> Yo borré ese uno

(La tercera aclaró una cifra que me extrañó: la base mostraba 110 productos mientras la carga había visto 111. La carga corrió al levantar el proyecto; después el autor borró un producto desde la interfaz de Docker.)

## Propuesta de la IA

- `docker-compose.yml` con `db` → `api` → `load` → `web`, sin Adminer. `api` espera a `db` sana y `load` espera a `api` sana (`service_healthy`); `web` espera a que `load` **termine bien** (`service_completed_successfully`), porque `load` es una tarea que termina y no puede estar "healthy". Db, api y web tienen `healthcheck` y `restart: unless-stopped`; `load`, `restart: "no"`. Puertos literales 5432, 3000 y 3001 (decisiones 97 a 99 y 102).
- `api/Dockerfile` y `web/Dockerfile` multi-stage (primero `build`, después `server`), con sus `.dockerignore`, sin root. La API ejecuta las migraciones compiladas con el CLI de TypeORM antes de arrancar (sin `ts-node`) y el Front usa la salida `standalone` (decisiones 100 y 101). Nuevo script `migration:run:prod`. El plan y los números están en `ia/planes/03-plan-docker.md`.
- **Verificación con Docker real:** desde una base vacía y en un proyecto aparte, para no tocar los datos del autor (decisión 104): la cadena arranca en el orden pedido (db :32, api :39, carga :45 a :47 con salida 0, web :48), la base queda con 5 categorías, 17 subcategorías, 111 productos, 9 rechazadas y 2 usuarios, y todo responde 200. Repetir la carga no duplica nada. Después, sobre la base de desarrollo y los puertos reales, los tres puertos abren desde Windows por `localhost` y `127.0.0.1`.
- **Un error mío corregido:** probé el reinicio automático con `docker kill`, que Docker trata como parada manual y por eso no reinició; la comprobación no valía. La rehice con un contenedor que termina solo (2 reinicios) y comprobé las políticas de los cuatro servicios. No pude forzar la caída del proceso real de la API desde fuera, y lo dejo dicho (decisión 103).
- **Windows:** los puertos están fuera de los rangos reservados, pero el servicio `postgresql-x64-17` está parado con inicio automático y tras reiniciar tomará el 5432. No lo cambié porque es un ajuste del sistema (decisión 102).

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer.

## Refutación o ajuste del autor

Pendiente.
