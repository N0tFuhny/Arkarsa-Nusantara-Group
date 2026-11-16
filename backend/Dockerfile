FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./backend/
COPY frontend/ /app/frontend/

USER node
EXPOSE 5000
CMD ["node", "backend/server.js"]
