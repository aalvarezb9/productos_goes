# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1 · build: instala las dependencias y compila Next.js. La configuración
# del Front (la dirección de la API y el secreto) está escrita en
# `src/config/environment.ts`, así que no hay variables ni build args.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

# pnpm, en la versión que fija `packageManager` de package.json.
RUN corepack enable

# Primero solo los archivos de dependencias, para reutilizar esta capa mientras no cambien.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ---------------------------------------------------------------------------
# Etapa 2 · server: la imagen que se ejecuta. `output: 'standalone'` deja en
# `.next/standalone` un servidor mínimo con solo las dependencias que usa; no
# hace falta `node_modules` completo, ni pnpm, ni el código fuente.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS server
ENV NODE_ENV=production \
    PORT=3001 \
    HOSTNAME=0.0.0.0
WORKDIR /app

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static

USER node
EXPOSE 3001

CMD ["node", "server.js"]
