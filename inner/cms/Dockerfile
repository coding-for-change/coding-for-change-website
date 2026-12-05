FROM node:22-alpine AS build
# Pinned (not @latest) so behavior changes between pnpm versions can't silently break the build.
RUN corepack enable && corepack prepare pnpm@10.34.5 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# next build sets NODE_ENV=production, which disables push:true in payload.config.ts
RUN pnpm build

# Runtime: the same /app, without pnpm and npm. Both bundle dependencies with
# known vulnerabilities (tar, glob, minimatch, sigstore, …) that no release
# fixes yet, and neither is needed to run the CMS. `apk upgrade` picks up
# Alpine fixes the base image does not have yet.
FROM node:22-alpine
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
COPY --from=build /app ./
EXPOSE 3000
# Apply any pending migrations before starting the production server. The
# binaries are called directly, as there is no pnpm in this image.
CMD ["sh", "-c", "node_modules/.bin/payload migrate && node_modules/.bin/next start"]
