FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/server/package.json packages/server/
COPY packages/client/package.json packages/client/

RUN npm ci -w @codecompass/shared -w @codecompass/client --include-workspace-root

COPY packages/shared packages/shared
COPY packages/client packages/client

RUN npm run build -w @codecompass/shared && npm run build -w @codecompass/client

FROM nginx:stable-alpine

COPY packages/client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/client/dist /usr/share/nginx/html
