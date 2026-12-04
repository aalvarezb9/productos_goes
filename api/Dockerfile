# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1 · build: instala todas las dependencias, compila y deja solo las de
# producción. Nada de esto llega a la imagen final salvo `node_modules` ya
# podado y `dist`.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

# pnpm, en la versión que fija `packageManager` de package.json.
RUN corepack enable

# Primero solo los archivos de dependencias: mientras no cambien, esta capa (la
# más lenta) se reutiliza aunque cambie el código.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN pnpm build

# Fuera typescript, jest, eslint, ts-node…: el servidor solo necesita las de producción.
RUN pnpm prune --prod

# ---------------------------------------------------------------------------
# Etapa 2 · server: la imagen que se ejecuta. Solo `dist` y las dependencias de
# producción, sin código fuente, sin compilador y sin usuario root.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS server
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

USER node
EXPOSE 3000

# Las migraciones se ejecutan SIEMPRE antes de arrancar (el esquema nunca se
# crea con `synchronize`). Es idempotente: si no hay nada pendiente, no hace nada.
# `exec` hace que la API reciba las señales de parada. El comando de la carga
# inicial (`node dist/cli/load.js`) sustituye a este CMD en docker-compose.yml.
CMD ["sh", "-c", "node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js && exec node dist/main"]
