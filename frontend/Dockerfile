# Build stage
FROM node:22-alpine AS build

WORKDIR /app

# Copy dependency configs
COPY package.json package-lock.json* ./

# Install dependencies including the specific windows binding so compile doesn't fail on cache references
RUN npm ci || npm install

# Copy source code and config files
COPY . .

# Compile and bundle project
RUN npm run build

# Production server stage
FROM nginx:alpine

# Copy built artifacts from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx proxy settings
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
