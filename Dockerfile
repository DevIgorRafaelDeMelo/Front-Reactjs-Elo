FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json server.mjs ./
COPY public ./public
ENV HOST=0.0.0.0 NODE_ENV=production
CMD ["node", "server.mjs"]
