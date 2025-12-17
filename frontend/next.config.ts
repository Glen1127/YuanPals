import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

// 1. 定义一个扩展接口，允许 eslint 和 typescript 字段存在
// 这样既满足了 NextConfig 的标准，又允许这些特定字段
interface ExtendedNextConfig extends NextConfig {
  eslint?: {
    ignoreDuringBuilds?: boolean;
  };
  typescript?: {
    ignoreBuildErrors?: boolean;
  };
  output?: "standalone" | "export";
}

// 2. 使用这个扩展类型
const nextConfig: ExtendedNextConfig = {
  output: "standalone",
  
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  }
};

// 3. 导出 (withNextIntl 内部会处理类型兼容)
export default withNextIntl(nextConfig);