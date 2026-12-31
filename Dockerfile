# One image that serves the website and the API on one address.

FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Public contact details, built into the page. Never pass a secret here.
ARG VITE_CONTACT_TELEGRAM="" VITE_CONTACT_WHATSAPP="" VITE_CONTACT_EMAIL=""
ARG VITE_SOCIAL_FACEBOOK="" VITE_SOCIAL_INSTAGRAM="" VITE_SOCIAL_TIKTOK="" VITE_SOCIAL_LINKEDIN=""
RUN npm run build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
COPY backend/prisma7.config.ts ./
# Includes the Prisma CLI, which applies migrations at release time.
RUN npm ci
COPY backend/ ./
COPY --from=frontend /app/frontend/dist /app/frontend/dist
RUN mkdir -p /data/uploads /data/private-uploads && chown -R node:node /data
ENV NODE_ENV=production PORT=4000 FRONTEND_DIST=/app/frontend/dist \
    UPLOAD_DIR=/data/uploads PRIVATE_UPLOAD_DIR=/data/private-uploads
VOLUME /data
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:4000/api/health/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "main.js"]
