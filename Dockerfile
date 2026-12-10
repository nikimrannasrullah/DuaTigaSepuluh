# syntax=docker/dockerfile:1
# DuaTigaSepuluh — production image (single container: API + Socket.IO + built frontend).

FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---- build everything
FROM base AS build
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY shared shared
COPY backend backend
COPY frontend frontend
RUN npm run build

# ---- runtime: production dependencies only
FROM base AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_URL=file:/app/data/duatigasepuluh.db \
    AUDIO_ASSET_PATH=assets/audio
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev --workspace=backend --include-workspace-root=false && npm cache clean --force
COPY shared shared
COPY backend/prisma backend/prisma
COPY backend/scripts backend/scripts
RUN node backend/scripts/prisma.mjs generate
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/frontend/dist frontend/dist
COPY assets assets
RUN mkdir -p /app/data && chown -R node:node /app/data /app/assets
USER node
VOLUME ["/app/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Apply migrations, seed built-in content (idempotent), then start.
CMD ["sh", "-c", "node backend/scripts/prisma.mjs migrate deploy && node backend/dist/seed.js && node backend/dist/index.js"]
