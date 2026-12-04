# 22 · Error al firmar el token del login (B4)

## Prompt del autor

> En el servicio de login, haz el sign fuera de la respuesta para capturar cualquier error que pueda ocurrir y así indicar que hubo un error en el login

## Propuesta de la IA

- `AuthService.login` firma el token fuera del `return`, en un método privado `signToken` con `try/catch`: `const accessToken = this.signToken(payload, secret); return { accessToken };`.
- Si la firma falla, se lanza `Error en el login: no se pudo firmar el token (<motivo>)` y el error original se conserva como `cause`.
- **Tipo de error.** Se lanzó un `Error` y no una `HttpException`: así el filtro global responde 500 con el mensaje técnico y el detalle (HU-02.10). Con una `HttpException` el detalle se perdería. No es un 401, porque no es un problema de credenciales.
- SDD: los tests se escribieron primero. Para forzar un fallo real, sin mocks, se usa un usuario cuyo `id` es un `BigInt`, que no se puede serializar a JSON. Cubren: el mensaje "Error en el login" con el motivo, que no es un 401, que se conserva la causa original (`TypeError`) y, en el controlador, la respuesta 500 con la envoltura de error y el detalle.
- Se añadió el 500 a la documentación Swagger del login y el criterio `HU-03.2c` a la especificación.
- Verificación: 119 pruebas unitarias, 44 con base real, `typecheck`, lint y build en verde.

Incidencia del proceso: el primer intento de añadir los tests falló en el shell, que mutiló las comillas de una plantilla, pero parte de los cambios sí se había aplicado; al repetirlo se duplicó un bloque en el spec del servicio. Se detectó al comprobar los archivos, se quitó el duplicado y se corrigió la línea dañada.

## Refutación o ajuste del autor

Pendiente.
