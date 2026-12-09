FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY static ./static
ENV NODE_ENV=production
EXPOSE 8090
CMD ["node", "src/cli.js", "serve", "--port", "8090", "--host", "0.0.0.0"]
