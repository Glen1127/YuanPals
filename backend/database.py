# backend/database.py
from prisma import Prisma

# 初始化一个全局唯一的 db 实例
db = Prisma()