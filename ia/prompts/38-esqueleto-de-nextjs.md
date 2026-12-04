# 38 · Esqueleto de Next.js (F1)

## Prompt del autor

> Sí, borra esos ejemplos. No se adaptan a lo que queremos

(Respuesta a la propuesta de generar el esqueleto de Next.js en una carpeta temporal y copiar solo lo necesario, como se hizo con Nest.)

## Propuesta de la IA

- **Esqueleto limpio.** `create-next-app` 16 se ejecutó en una carpeta temporal. Se descartó: imágenes de muestra (`public/*.svg`), el icono, `globals.css`, `page.module.css`, las fuentes de Google, el `README.md`, su propio repositorio git y su configuración de ESLint. Quedó `web/` con 10 archivos: `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.prettierrc`, `pnpm-workspace.yaml`, `.gitignore` y dos páginas mínimas (`layout.tsx` y una `page.tsx` provisional).
- **Hallazgo en el esqueleto generado**: `next.config.ts` activaba `cacheComponents` y `partialPrefetching`, funciones experimentales que cambian cómo se renderiza y no encajan con una SPA que lee `localStorage`; se quitaron.
- **Versiones fijadas**: Next.js 16.5, React 19, `react-bootstrap` 2.10 y Bootstrap 5.3; ESLint 9 (el esqueleto traía la 10) y TypeScript 5.9 (no se actualiza a la 7 porque `typescript-eslint` exige menos de 6.1).
- **Variables de entorno**: `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_JWT_SECRET` van en el `.env` de la raíz, el único lugar de configuración, y `next.config.ts` lo carga con `@next/env`. Se comprobó que `${JWT_SECRET}` se expande de verdad.
- **Mismas reglas de tipado que el backend** en ESLint (sin `any`, con tipos de retorno, sin promesas sin esperar); se comprobó con un archivo de ejemplo que falla con tres errores.
- **`AGENTS.md`**: `next dev` lo escribe solo en cada arranque (instrucciones para agentes de IA); como no es parte del proyecto, se borró y se ignora en `web/.gitignore`. No se leyó la documentación de Next que menciona más allá de lo necesario: se verificó ejecutando.
- Scripts: `dev` y `start` en el puerto 3001, `lint` y `typecheck`. `output: 'standalone'` y `engines` como en `api/`.
- **Verificación**: `typecheck`, `lint` y `build` pasan; con `pnpm dev` la página responde 200 en `localhost:3001`, con `lang="es"`, el título correcto y los estilos de Bootstrap 5.3 servidos (278 KB). Los puertos 3000 y 3001 estaban libres.

F1 no tiene pruebas propias: Jest se configura en la tarea siguiente (F2), y esta tarea se verifica con `build`, `lint` y `typecheck`, como dice el plan.

## Refutación o ajuste del autor

Pendiente.
