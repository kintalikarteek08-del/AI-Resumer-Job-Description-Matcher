FROM node:20-slim AS client-build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

FROM node:20-slim AS production

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev

COPY server/ ./server/
RUN npm run check:server

COPY --from=client-build /app/client/dist ./client/dist

EXPOSE 8080
CMD ["node", "server/index.js"]