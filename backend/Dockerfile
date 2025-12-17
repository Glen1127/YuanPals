# 🔴 核心修改：使用 DaoCloud 国内镜像源加速 Python 下载
FROM docker.m.daocloud.io/library/python:3.9-slim

WORKDIR /app

# 换源加速 pip 安装
RUN sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources \
    && pip config set global.index-url https://mirrors.aliyun.com/pypi/simple/ \
    && pip config set global.trusted-host mirrors.aliyun.com

# 安装系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# 生成 Prisma Client
RUN python -m prisma generate

EXPOSE 5000

# 启动命令 (关闭重载器，确保稳定退出)
CMD ["hypercorn", "app:app", "--bind", "0.0.0.0:5000", "--workers", "1", "--keep-alive", "5"]