# 🔴 阶段 1：构建 (升级到 Node 20，满足 Next.js 需求)
FROM docker.m.daocloud.io/library/node:20-alpine AS builder

WORKDIR /app

# 设置 npm 淘宝源/腾讯源 (可选，但推荐)
RUN npm config set registry https://registry.npmmirror.com

COPY package*.json ./
RUN npm install

COPY . .

# 注入环境变量 (确保构建时能读到 API 地址)
# 注意：这里写的 localhost 是给构建用的，实际运行时如果有变动需在 docker-compose 里覆盖
ENV NEXT_PUBLIC_API_URL=http://127.0.0.1:5000/api
RUN npm run build

# 🔴 阶段 2：运行 (同样升级到 Node 20)
FROM docker.m.daocloud.io/library/node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV production

# 复制构建产物 (Standalone 模式)
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/.next/standalone ./

EXPOSE 3000

CMD ["node", "server.js"]