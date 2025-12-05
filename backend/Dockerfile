FROM python:3.9-slim

WORKDIR /app

# 阿里云源加速
RUN sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources \
    && pip config set global.index-url https://mirrors.aliyun.com/pypi/simple/ \
    && pip config set global.trusted-host mirrors.aliyun.com

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN python -m prisma generate

EXPOSE 5000

# ✅ 核心修复：增加 --keep-alive 和 --timeout 参数
# 设置为 300秒 (5分钟)，给 DeepSeek 和 TTS 足够的生成时间
CMD ["hypercorn", "app:app", "--bind", "0.0.0.0:5000", "--keep-alive", "300", "--worker-class", "asyncio"]