# Build ==========================================================================================
FROM node:22-alpine AS build

WORKDIR /build

# npm ci from the lockfile in its own layer, for the same reason the backend resolves Maven
# dependencies in one: source changes should not re-install node_modules.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# --mode prod reads .env.prod. Every VITE_ value is inlined into the bundle here and is therefore
# public; nothing secret is passed in, and none is needed - the app calls its own origin.
RUN npm run build

# Serve ==========================================================================================
FROM nginx:1.27-alpine

COPY --from=build /build/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
    CMD wget -q --spider http://localhost/ || exit 1
