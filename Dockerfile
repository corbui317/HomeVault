# Multi-stage build for HomeVault

# Base stage - common for all environments
FROM node:18-alpine AS base

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

WORKDIR /app

# Development stage for backend
FROM base AS development

# Copy package files for dependency installation
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install all dependencies (including dev dependencies)
RUN npm install && cd backend && npm install

# Copy source code (will be mounted as volume in dev)
COPY . .

# Create uploads directory
RUN mkdir -p uploads

EXPOSE 5000

# Use nodemon for hot-reload in development (backend only)
CMD ["dumb-init", "sh", "-c", "cd backend && npm run dev"]

# Frontend development stage
FROM node:18-alpine AS frontend-dev

WORKDIR /app

# Copy frontend package files
COPY frontend/package*.json ./

# Install dependencies
RUN npm install

# Copy frontend source (will be mounted as volume in dev)
COPY frontend/ ./

EXPOSE 3000

CMD ["npm", "start"]

# Builder stage - builds the production assets
FROM base AS builder

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies for building
RUN npm ci --only=production && \
    cd backend && npm ci --only=production && \
    cd ../frontend && npm ci

# Copy source code
COPY . .

# Build frontend
RUN cd frontend && npm run build

# Production stage - final optimized image
FROM base AS production

# Create app user and group
RUN addgroup -g 1001 -S nodejs && \
    adduser -S homevault -u 1001 -G nodejs

WORKDIR /app

# Copy node_modules from builder
COPY --from=builder --chown=homevault:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=homevault:nodejs /app/backend/node_modules ./backend/node_modules

# Copy application files
COPY --from=builder --chown=homevault:nodejs /app/backend ./backend
COPY --from=builder --chown=homevault:nodejs /app/frontend/build ./frontend/build
COPY --from=builder --chown=homevault:nodejs /app/package*.json ./
COPY --from=builder --chown=homevault:nodejs /app/server.js ./
COPY --from=builder --chown=homevault:nodejs /app/dev.js ./

# Create uploads directory with proper permissions
RUN mkdir -p uploads && chown -R homevault:nodejs uploads

# Switch to non-root user
USER homevault

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:5000/health || exit 1

# Start application with dumb-init for proper signal handling
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
