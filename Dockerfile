# syntax=docker/dockerfile:1

ARG NODE_IMAGE=node:24-bookworm-slim

# ---- build: compile the SvelteKit app ---------------------------------------
# Runs on the build host's native platform (no QEMU): build/ is plain JS.
FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
# `prepare` compiles Paraglide messages during install, so it needs these first.
COPY project.inlang ./project.inlang
COPY messages ./messages
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build

# ---- prod-deps: production node_modules for the TARGET platform -------------
# Native modules (better-sqlite3, @node-rs/argon2) must match the target arch. Both ship
# prebuilt binaries in their packages, so install scripts (node-gyp) are skipped entirely.
FROM ${NODE_IMAGE} AS prod-deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --ignore-scripts \
	&& rm -rf node_modules/.bin

# ---- runtime ----------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime
ARG VERSION=dev
LABEL org.opencontainers.image.title="real-life-mmo" \
	org.opencontainers.image.description="Tabletop one-shot companion with an MMO-style interface" \
	org.opencontainers.image.version="${VERSION}"

ENV NODE_ENV=production \
	PORT=3000 \
	HOST=0.0.0.0 \
	DATA_DIR=/data \
	MAX_UPLOAD_MB=10 \
	BODY_SIZE_LIMIT=10M

WORKDIR /app
COPY --from=prod-deps --chown=node:node /app/package.json ./package.json
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --chown=node:node drizzle ./drizzle

# Create the data dir owned by `node` before declaring the volume, so named volumes
# start out writable. (Bind mounts keep host ownership: make ./data writable by uid 1000.)
RUN mkdir -p /data && chown node:node /data
VOLUME /data

USER node
EXPOSE 3000

# /login exists without a session; any HTTP response < 500 means the server is up
# (it may redirect to /setup on a fresh database).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login',{redirect:'manual'}).then(r=>process.exit(r.status<500?0:1),()=>process.exit(1))"

CMD ["node", "build"]
