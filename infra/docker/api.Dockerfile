ARG NODE_VERSION=26.15.1

FROM node:${NODE_VERSION}-bookworm-slim AS builder

WORKDIR /app

RUN npm install --global corepack && corepack enable

COPY package.json yarn.lock .yarnrc.yml ./
COPY tsconfig.json tsconfig.base.json ./

COPY packages/model-provider ./packages/model-provider
COPY packages/inference ./packages/inference
COPY apps/api ./apps/api

RUN yarn install --immutable
RUN yarn build

# Remove development dependencies from the runtime workspace.
RUN yarn workspaces focus @richpong-ai/api --production

FROM node:${NODE_VERSION}-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV API_HOST=0.0.0.0
ENV API_PORT=8080

WORKDIR /app

COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules

COPY --from=builder --chown=node:node /app/packages/model-provider/package.json ./packages/model-provider/
COPY --from=builder --chown=node:node /app/packages/model-provider/dist ./packages/model-provider/dist

COPY --from=builder --chown=node:node /app/packages/inference/package.json ./packages/inference/
COPY --from=builder --chown=node:node /app/packages/inference/dist ./packages/inference/dist

COPY --from=builder --chown=node:node /app/apps/api/package.json ./apps/api/
COPY --from=builder --chown=node:node /app/apps/api/dist ./apps/api/dist

USER node

EXPOSE 8080

CMD ["node", "apps/api/dist/server.js"]
