import "./globals.css";
import type { Metadata } from "next";
import { Noto_Sans_SC, Noto_Serif_SC } from "next/font/google"; // ✅ 引入 Google Fonts
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { Toaster } from "@/components/ui/sonner"; // 確保你有這個組件，如果沒有可以先註釋掉

// 1. 配置無襯線字體 (正文/UI)
const notoSans = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
});

// 2. 配置宋體 (命理/標題/卡片)
const notoSerif = Noto_Serif_SC({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "元伴 YuanPals - AI 命定伴侶",
  description: "新中式賽博玄學 AI 伴侶",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 獲取服務端語言環境
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className={`${notoSans.variable} ${notoSerif.variable}`}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider messages={messages}>
          {children}
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}