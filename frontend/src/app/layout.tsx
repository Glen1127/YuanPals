import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
// 👇 关键修改：引入新的 Sonner 组件
import { Toaster } from "@/components/ui/sonner"; 

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "YuanPals",
  description: "Connect to your Destiny",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <main>{children}</main>
        {/* 👇 关键修改：挂载全局提示器 */}
        <Toaster /> 
      </body>
    </html>
  );
}