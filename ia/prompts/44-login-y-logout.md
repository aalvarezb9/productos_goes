# 44 · Login y logout (F7)

## Prompts del autor

> Sí, elimina "front en construcción" y que rediriga al panel de products cuando haya sesión

(Respuesta a mi propuesta de que la raíz `/` redirija a `/products` con sesión y a `/login` sin ella.)

Durante la tarea, el autor añadió tres indicaciones, en este orden:

> Usa en environments.ts … Quise decir, environment.ts

> No, quise decir un environment.ts que exporte una variable tipo json con las variables de entorno

> Pero el valor de cada variable debe estar en el mismo json; no debe venir de un .env

> De ahora en adelante solo crea tests para páginas y componentes renderizables

Y, ya con la tarea verificada y antes de aprobar el commit:

> Primero ordena el código de la web. Crea directorios con cada componente en su lugar

(Cada componente pasa a su carpeta `components/Nombre/` con su spec y un `index.ts`; ver la decisión 78.)

## Propuesta de la IA

- `web/src/api/auth.ts`: `login({ username, password })` con `GET /auth/login`, `auth: false`. `LoginForm` con `react-hook-form` y `zod` (usuario recortado, contraseña tal cual), con un toast "Revisa los campos marcados" además del error junto a cada campo. `RedirectIfAuthenticated` (guard de `/login`), `AppNavbar` (nombre, usuario con su rol y "Cerrar sesión"), `SessionLoading`, las páginas `/login`, `/products` (provisional hasta F8) y la raíz `/`, que redirige según la sesión.
- Dependencias fijadas, con peers verificados: `react-hook-form` 7.92, `zod` 4.6 y `@hookform/resolvers` 7.0.
- SDD: 9 specs escritos primero; fallaron por módulo inexistente o por el cambio de comportamiento de la raíz. Resultado final: 349 pruebas, `typecheck`, `lint` y `build` en verde. Dos hallazgos de las pruebas: `isInvalid` no pone `aria-invalid` (decisión 76), y el formulario no debe navegar por su cuenta (decisión 77).
- **Prueba de mutación manual:** 4 fallos a propósito (el login con el token de la sesión anterior, no recortar el usuario, el guard que enseña el formulario mientras carga, la raíz que redirige sin saber si hay sesión); cada uno rompió pruebas (3, 2, 1 y 3).

**Lo que solo se vio en el navegador real.** Con la API y la base de datos reales, enviar una contraseña mostró "Ocurrió un error inesperado" en lugar de "Contraseña incorrecta". La consola decía `NEXT_PUBLIC_JWT_SECRET no está configurada`, y la red no registraba ninguna petición. Las 351 pruebas pasaban porque fijan las variables ellas mismas. La causa: `@next/env` guarda en caché el primer `.env` que carga y no leía el de la raíz. Lo reproduje con el orden real de Next antes de corregirlo (decisión 74). El autor decidió además poner los valores en `environment.ts` (decisión 73), lo que elimina esa carga.

**Ambigüedad resuelta a base de aclaraciones.** El primer mensaje, "Usa en environments.ts", no decía qué usar ni cómo. Interpreté "centralizar la lectura de las variables" y construí un objeto con getters; el autor aclaró dos veces hasta llegar a lo que quería: un objeto plano, con los valores escritos dentro y sin `.env`. Esas dos primeras versiones se descartaron.

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer en esta tarea.

## Refutación o ajuste del autor

Los tres cambios de dirección de `environment.ts` y la regla de pruebas solo para pantallas y componentes, ya recogidos en las decisiones 73 y 75. Pendiente lo que el autor quiera añadir al revisar la tarea.
