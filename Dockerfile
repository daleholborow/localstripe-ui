# Stage 1: Build Vue app
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with nginx + reverse proxy to localstripe
FROM nginx:alpine

# nginx:alpine auto-runs envsubst on /etc/nginx/templates/*.template
# and outputs to /etc/nginx/conf.d/ at startup.
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Default localstripe URL - override via environment variable in Aspire/Compose
ENV LOCALSTRIPE_URL=http://localhost:8420

EXPOSE 8080
