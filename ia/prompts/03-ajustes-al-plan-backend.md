# 03 · Ajustes al plan del backend

## Prompt del autor

> El plan del backend está bien. Tengo las siguientes observaciones:
> - Especifica la creación del guard/decorador encargado de validar roles.
> - En el filter de errores, añade un else al final encargado de devolver un error genérico "Error desconocido" para no crashear la api en caso de un error no capturado.
> - Recuerda que la lógica de negocio va en el servicio correspondiente, el controlador solo se encarga de validar DTOs, roles, endpoints, y delegar al servicio.
> - Transforma cada respuesta para tener la estructura estándar ({status, data}).
> - Documenta cada endpoint con swagger.
> - En la configuración de la base de datos, no coloques el 'synchronize = true' para evitar pérdidas no deseadas; así que, siempre ejecuta el comando de migraciones.
>
> Respecto a las decisiones pendientes, elijo typeorm. Para el tratamiento de filas sucias, acepto tu recomendación, ya que la idea central de la migración de datos es comunicar qué se hizo y capturar los errores para mostrarlos al ejecutor del script/proceso de población de data. Acepto tu propuesta de reinicio automático.

## Propuesta de la IA

Plan actualizado en [`planes/01-plan-backend.md`](../planes/01-plan-backend.md):

- **Roles:** tarea propia con enum `Role`, decorador `@Roles()`, `RolesGuard` global con `Reflector` y decorador `@Public()` para las rutas sin token, más los tests del guard.
- **Filtro de errores:** tres ramas (`HttpException`, `Error` con mensaje técnico y detalle, y un `else` final con "Error desconocido"), más handlers de proceso.
- **Capas:** tabla de responsabilidades; el controlador valida y delega, el servicio contiene la lógica y el repositorio las consultas.
- **Respuesta estándar:** `ResponseInterceptor` global con `{ status, data }`; errores con `{ status, data: null, message, detail? }`.
- **Swagger:** en `/api/docs`, con cada endpoint y DTO documentado y un decorador `@ApiEnvelope`.
- **Migraciones:** `synchronize: false` siempre y scripts `migration:generate`, `migration:run` y `migration:revert`; `migration:run` antes de arrancar.
- **Decisiones registradas:** TypeORM, tratamiento de filas sucias y reinicio automático.

Dos puntos señalados para confirmar: la envoltura cambia la forma de `POST /auth/login` (el token queda en `data.accessToken`, no en `{ accessToken }` como dice HU-03) y `GET /products` ya no devuelve un arreglo directo.

## Refutación o ajuste del autor

Añadió una última regla de tipado (ver [04](04-tipado-de-modelos.md)).
