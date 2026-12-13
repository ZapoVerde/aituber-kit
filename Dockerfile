# Production image for the patched AITuberKit fork.
# Build context is this checkout (stacks/aituber/compose.yaml points here).
FROM node:24-bookworm AS build

ARG AITUBER_SITE_URL=https://avatar.aianvil.app

# canvas / ffmpeg native build deps
RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 make g++ pkg-config \
      libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Next.js inlines NEXT_PUBLIC_* at build time. Start from upstream defaults,
# then override the one value that is deployment-specific.
RUN cp .env.example .env \
    && sed -i "s|^NEXT_PUBLIC_SITE_URL=.*|NEXT_PUBLIC_SITE_URL=\"${AITUBER_SITE_URL}\"|" .env \
    && npm run build

FROM node:24-bookworm-slim AS run

# Runtime shared libraries for the native canvas binding.
RUN apt-get update && apt-get install -y --no-install-recommends \
      libcairo2 libpango-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 libuuid1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app ./

EXPOSE 3000

CMD ["npm", "start"]
