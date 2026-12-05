# Build stage
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
ENV INNER_SITE_URL=/
RUN npm run build

# Production dependencies only: the Express server's four packages. The
# webpack/babel toolchain is in devDependencies and stays out of the image.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Production stage
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# `apk upgrade` picks up Alpine fixes the base image does not have yet. npm
# goes: the server runs with plain `node`, and the npm bundled with Node
# carries vulnerable dependencies (tar, pacote, sigstore, …) no release fixes.
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/public ./public
COPY --from=build /app/server ./server
COPY --from=build /app/package.json ./
EXPOSE 8080
CMD ["node", "server/index.ts"]
