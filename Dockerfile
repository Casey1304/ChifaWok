FROM node:22-alpine AS web-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json tsconfig.app.json postcss.config.js tailwind.config.js ./
COPY src ./src
COPY public ./public
COPY backend/prisma/carta-ampliada.json ./backend/prisma/carta-ampliada.json
RUN npm run build -- --configuration production,connected

FROM node:22-alpine AS api-build
WORKDIR /app
RUN apk add --no-cache openssl
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
RUN npm ci --no-audit --no-fund
COPY backend/nest-cli.json backend/tsconfig*.json ./
COPY backend/src ./src
RUN npm run prisma:generate && npm run build

FROM api-build AS ops
USER node
CMD ["sh", "-c", "npm run prisma:migrate:deploy && npm run seed:produccion && if [ \"$CHIFAWOK_SEED_PEDIDOS\" = 1 ]; then ./node_modules/.bin/ts-node prisma/seed-pedidos-produccion.ts; fi && if [ \"$CHIFAWOK_SEED_VOZ\" = 1 ]; then ./node_modules/.bin/ts-node prisma/seed-voz-produccion.ts; fi"]

FROM api-build AS api-deps
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production SERVE_WEB_DIR=/app/web
RUN apk add --no-cache openssl
COPY --from=api-deps /app/node_modules ./node_modules
COPY --from=api-build /app/dist ./dist
COPY --from=web-build /app/dist/chifawok/browser ./web
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
