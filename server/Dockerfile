
# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Enable pnpm
RUN corepack enable

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source
COPY tsconfig.json ./
COPY src ./src

# Compile TypeScript
RUN pnpm build


# Stage 2: Production
FROM node:22-alpine AS runner

WORKDIR /app

RUN corepack enable

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy compiled output
COPY --from=builder /app/dist ./dist

# Production port
ENV NODE_ENV=production

EXPOSE 5000

CMD ["pnpm", "start"]
