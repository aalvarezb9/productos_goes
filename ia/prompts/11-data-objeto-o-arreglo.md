# 11 · `data` puede ser un objeto o un arreglo de objetos

## Prompt del autor

> En el response interceptor, recuerda que data puede ser un json o un array de jsons, dependiendo de si la consulta es un getOne o findAll/query

## Propuesta de la IA

El tipo genérico ya aceptaba ambos casos, pero no lo expresaba ni lo probaba. Se ajustó la tarea de respuesta estándar:

- `ApiData = object | null` documenta los tres casos: objeto (getOne), arreglo de objetos (findAll / query) y `null`. `ApiResponse<T extends ApiData>` rechaza primitivos.
- El interceptor devuelve `data: null` cuando el handler no devuelve nada (por ejemplo, un borrado). Antes, `data` habría desaparecido del JSON.
- Tests (escritos primero): `findAll` devuelve un arreglo, `getOne` devuelve un objeto, una operación sin cuerpo devuelve `data: null`, y una prueba de tipos que comprueba que `ApiResponse<string>` no compila.
- Hallazgo: Jest está configurado con `isolatedModules` y no comprueba tipos, de modo que los `@ts-expect-error` no se validaban. Se añadió el script `pnpm typecheck` (`tsc --noEmit`), que detectó la directiva sin cumplir antes de implementar y pasa después. Este script también cubre la prueba de tipos de `JwtPayload` de la tarea anterior.
- Verificación: `typecheck`, 17 pruebas Jest, lint y build en verde.

## Refutación o ajuste del autor

Pendiente.
