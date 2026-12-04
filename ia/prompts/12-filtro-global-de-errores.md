# 12 · Filtro global de errores (B1)

## Prompt del autor

> Sí

(Respuesta a la propuesta de la IA de hacer `feat(api): manejar errores de forma global sin tumbar la API`, que incluía terminar el proceso con código 1 ante errores no capturados.)

## Propuesta de la IA

- `AllExceptionsFilter` (`@Catch()` sin argumentos) con tres ramas y la envoltura de error `{ status, data: null, message, detail? }`:
  1. `HttpException`: respeta código y mensaje. Los errores del `ValidationPipe`, que traen un arreglo de mensajes, se unen en un solo texto.
  2. `Error`: 500 con el mensaje técnico y un `detail` con el detalle del driver de base de datos (si existe) y la traza (HU-02.10).
  3. Cualquier otro valor lanzado (un string, `null`): 500 con "Error desconocido".
- `registerProcessHandlers`: ante `uncaughtException` o `unhandledRejection` registra el error y termina con código 1, para que Docker (`restart: unless-stopped`) lo levante limpio. Se eligió terminar y no seguir vivo porque un error no capturado deja el proceso en un estado dudoso.
- `configureApp` registra el filtro, así que los tests ejercitan la configuración real.
- SDD: los specs se escribieron primero y fallaron por la causa esperada. Cubren: 404 y 403 con la envoltura, un `Error` con mensaje y traza, un string y `null` lanzados (500 "Error desconocido"), que la API sigue respondiendo después de los errores, los mensajes de validación, y los handlers de proceso con un proceso simulado.
- Verificación: `typecheck`, 27 pruebas Jest, lint y build en verde; la API arranca y un 404 real sale con la envoltura de error.

Se corrigieron dos errores de lint al terminar: una comparación número-enum en el filtro y accesos sin tipar a un mock del spec.

## Refutación o ajuste del autor

Pendiente.
