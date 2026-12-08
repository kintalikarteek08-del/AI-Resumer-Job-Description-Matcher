FROM node:20-slim AS client-build

WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:20-slim AS production

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server/ ./server/
RUN npm run check:server

COPY --from=client-build /app/client/dist ./client/dist

EXPOSE 8080
CMD ["node", "server/index.js"]
