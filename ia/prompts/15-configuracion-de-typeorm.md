# 15 · Configuración de TypeORM con migraciones (B2)

## Prompts del autor

> Sí

(Respuesta a la propuesta de empezar B2 y de subir el commit pendiente de las especificaciones.)

> Verifica de nuevo esos puertos

(Tras interrumpir la instalación de dependencias, al ver que la IA descartaba puertos por contenedores de otros proyectos.)

> Detén el de 5432 y trabaja ahí

> Ya lo detuve, verifica el 5432

## Propuesta de la IA

- Push del commit `86fa1e2`, ya aprobado.
- **Puertos.** La primera comprobación mostró contenedores de otros proyectos en 3000, 3001 y 5433 y un PostgreSQL de Windows en 5432. Al verificar de nuevo, esos contenedores ya no estaban; el 5432 seguía ocupado por el servicio `postgresql-x64-17` y el 8080 por Windows. La IA propuso usar el 5433 solo en su shell, sin tocar el `.env` del repo; el autor prefirió liberar el 5432. La IA no pudo detener el servicio (faltaban permisos de administrador) y no intentó saltarse la elevación, así que el autor lo detuvo. Con el 5432 libre se levantó la base del proyecto con el compose tal cual, sin sobrescribir puertos.
- Tarea `chore(db): configurar TypeORM con migraciones`:
  - Dependencias: `@nestjs/typeorm`, `typeorm`, `pg`, `dotenv` y `@types/pg`.
  - `buildDataSourceOptions`: opciones compartidas por la aplicación y por el CLI, con `synchronize: false` y `migrationsRun: false` siempre.
  - `data-source.ts` para el CLI de TypeORM, `DatabaseModule` con `forRootAsync` y registro en `AppModule`.
  - Scripts `migration:generate`, `migration:run`, `migration:revert` y `migration:show`.
- SDD: el spec de las opciones se escribió primero y falló por la causa esperada.
- Verificación: `typecheck`, 40 pruebas Jest y lint en verde. Contra la base real, `pnpm migration:show` funciona y la API arranca conectada sin crear tablas (la única tabla es la `migrations` que crea el propio CLI).

Incidencias: `pnpm add typeorm` instaló la versión 1.1.4; aunque `@nestjs/typeorm` 11 la admite, se fijó la 0.3.31, la línea estable más extendida. Al probar el arranque, la API quedó en ejecución porque `pkill` no la detuvo en Windows; se identificó el proceso por su hora de inicio y se cerró.

## Refutación o ajuste del autor

Pendiente.
