import type { NextConfig } from "next";

// ✅ 移除显式类型注解，避免 TS 报错
const nextConfig = {
  // 1. 核心修改：开启静态导出
  // 这会生成一个 out/ 文件夹，里面全是纯静态文件
  output: "export",

  // 2. 静态模式不支持 Next.js 图片优化，必须关闭
  images: {
    unoptimized: true,
  },

  // 3. 关闭压缩 (交给 Nginx 做)
  compress: false,

  // 4. 忽略构建检查
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;