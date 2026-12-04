# 24 · Guard y decorador de roles (B4)

## Prompt del autor

> Empieza con esa tarea. Acepto tu propuesta de 401 sobre 403 para ese caso

(Respuesta a la propuesta de hacer `feat(auth): agregar guard y decorador de roles`, y a la pregunta sobre qué responder cuando una ruta con `@Roles()` llega al guard sin `request.user`.)

## Propuesta de la IA

- `@Roles(...roles)`: decorador con metadato; sirve en un método o en un controlador entero, y el del método manda sobre el de la clase.
- `RolesGuard`, global y registrado **después** de `JwtAuthGuard` en `AuthModule` (el orden de los `APP_GUARD` importa):
  - Rutas `@Public()`: pasa sin comprobar nada.
  - Sin `@Roles()` (o lista vacía): basta con estar autenticado.
  - Con `@Roles()`: si el rol del token no está en la lista, 403 "No tienes permisos para realizar esta operación".
  - Sin `request.user`: **401** y no 403, porque no hay una identidad que autorizar (decisión aprobada por el autor). En el caso normal el `JwtAuthGuard` ya responde antes.
- **O(1) por petición.** El arreglo de roles que guarda el decorador es siempre el mismo para una misma ruta, así que se convierte en `Set` una sola vez, con un `WeakMap` como caché, y las siguientes comprobaciones son una búsqueda en un `Set`.
- SDD: los tests se escribieron primero y fallaron por la causa esperada. Unitarios del guard (sin `@Roles()`, lista vacía, rutas públicas, rol permitido, 403, varios roles, 401 sin usuario) y pruebas HTTP con ambos guards: el manager lee pero no escribe, el admin puede todo, el 403 sale con la envoltura de error, el orden de los guards (400 sin secreto y 401 sin token antes de mirar el rol), un rol sin permiso nunca llega a ejecutar la ruta, y la prioridad del decorador del método sobre el de la clase.
- Prueba de punta a punta con PostgreSQL real: se carga el CSV, se inicia sesión con los usuarios reales y se comprueba, contra las rutas de prueba protegidas por los guards que registra `AuthModule`, que el manager recibe 403 al escribir y 200 al leer, y que el admin puede ambas cosas.
- Verificación: 166 pruebas unitarias, 48 con base real, `typecheck`, lint y build en verde.

## Refutación o ajuste del autor

Pendiente.
