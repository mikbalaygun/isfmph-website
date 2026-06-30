FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
WORKDIR /app
COPY . .
RUN npx prisma generate
RUN npx nest build
# Verify dist exists
RUN ls -la dist/

FROM node:20-alpine AS production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
# Prisma client
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
# Built app
COPY --from=build /app/dist ./dist
# Prisma schema + migrations + seed for migrate container
COPY prisma ./prisma
# ts-node + typescript needed for seed script
RUN npm install --no-save prisma ts-node typescript @types/node bcrypt

EXPOSE 3000
CMD ["node", "dist/src/main"]
