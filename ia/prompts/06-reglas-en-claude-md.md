# 06 · Reglas del backend en CLAUDE.md

## Prompt del autor

> Apruebo el commit, y añade las reglas al CLAUDE.md, haz commit y push

## Propuesta de la IA

- Ejecutar el commit aprobado del plan del backend y los registros de `ia/`.
- Añadir al `CLAUDE.md` una sección "Arquitectura del backend" con las reglas acordadas: responsabilidad por capa, roles y `@Public()`, respuesta estándar `{ status, data }` con la excepción del login, filtro global de tres ramas, Swagger, `synchronize: false` con migraciones siempre, tipado sin `any` y tipos base (`Identifiable`, `Coded`, `Auditable`).
- Ajustar la línea de Docker para que diga que `migration:run` se ejecuta antes de arrancar la API.
- Como el commit del `CLAUDE.md` no se había mostrado todavía, se muestra el mensaje antes de ejecutarlo, según la regla de sesión.

## Refutación o ajuste del autor

Pendiente.
