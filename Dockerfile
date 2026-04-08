# ── Stage 1: deps ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./
# Install only production deps
RUN npm ci --omit=dev


# ── Stage 2: builder (includes devDeps for any build steps) ───────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# If you add a build step (TypeScript, etc.) it goes here
# RUN npm run build


# ── Stage 3: production image ─────────────────────────────────────────────────
FROM node:20-alpine AS production

# Don't run as root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy production node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./

# Set ownership
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 3000

# Healthcheck so Docker/K8s knows when the app is ready
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
