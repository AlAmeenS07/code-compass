FROM node:24-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/server/package.json packages/server/
COPY packages/client/package.json packages/client/

RUN npm ci -w @codecompass/shared -w @codecompass/server --include-workspace-root

COPY packages/shared packages/shared
COPY packages/server packages/server

RUN npm run build -w @codecompass/shared && npm run build -w @codecompass/server
RUN npm prune --omit=dev -w @codecompass/shared -w @codecompass/server --include-workspace-root

FROM node:24-alpine
# The server runs git to clone repositories and read their history.
RUN apk add --no-cache git
# The volume for cloned repositories must belong to the user that runs the server.
RUN mkdir /data && chown node:node /data

WORKDIR /app/packages/server

COPY --from=build /app /app
USER node

CMD ["node", "dist/server.js"]
