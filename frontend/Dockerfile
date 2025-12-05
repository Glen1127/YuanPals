# 🟢 商業化優化版：純靜態託管
# 我們不再在伺服器上構建，而是直接複製本地生成好的 out/ 文件夾
# 這將極大節省伺服器的 CPU 和內存

FROM nginx:alpine

# 1. 複製本地構建好的靜態文件到 Nginx 目錄
# 注意：這要求我們在 deploy.sh 裡先執行 npm run build
COPY out /usr/share/nginx/html

# 2. 複製 Nginx 配置 (路由重寫)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]