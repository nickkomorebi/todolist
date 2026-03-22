# ── Stage 1: Build React frontend ──────────────────────────────────────────────
FROM node:22-alpine AS build-client

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ── Stage 2: Production server ─────────────────────────────────────────────────
FROM node:22-alpine AS server

WORKDIR /app

# Server dependencies only (no devDeps)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy server source
COPY server/ ./server/

# Copy built frontend from stage 1
COPY --from=build-client /app/client/dist ./client/dist

# SQLite data lives in a named volume mounted at /data
ENV NODE_ENV=production
ENV DB_PATH=/data/todos.db

# Ensure data directory exists (volume will mount here; pre-create for bare runs)
RUN mkdir -p /data

EXPOSE 3001

CMD ["node", "--no-warnings", "server/index.js"]
