"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl'; // ✅ 引入翻譯 Hook
import { motion, useScroll, useTransform } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail, Smartphone, Loader2 } from 'lucide-react';
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/auth`;

type LoginMode = 'phone' | 'email';

export default function LoginScreen() {
  const t = useTranslations('Login'); // ✅ 加載 Login 命名空間
  const tCommon = useTranslations('Common');
  const router = useRouter();
  
  const [mode, setMode] = useState<LoginMode>('phone');
  const [contact, setContact] = useState('');
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [isFocusedContact, setIsFocusedContact] = useState(false);
  const [isFocusedCode, setIsFocusedCode] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const y2 = useTransform(scrollY, [0, 300], [0, -30]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendCode = async () => {
    if (!contact) {
      toast.error(t('toastMissing'));
      return;
    }
    setIsLoading(true);
    try {
      const payload = mode === 'email' ? { email: contact } : { phone: contact };
      const res = await fetch(`${API_BASE}/send-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");

      toast.success(t('toastSent'));
      setCountdown(60);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown";
      toast.error(t('toastFail'), { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact || !code) {
      toast.warning(t('toastMissingCreds'));
      return;
    }
    if (!nickname.trim()) {
      toast.warning("请输入用户名，并确保唯一");
      return;
    }
    setIsLoading(true);
    try {
      const payload = mode === 'email' 
        ? { email: contact, code, nickname: nickname.trim() } 
        : { phone: contact, code, nickname: nickname.trim() };

      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login Failed");

      toast.success(t('toastSuccess'));

      if (data.uid) localStorage.setItem("uid", data.uid);
      if (data.token) localStorage.setItem("token", data.token);

      if (data.isNewUser || !data.hasRole) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown";
      toast.error(t('toastDeny'), { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative min-h-screen overflow-hidden bg-[#0d0520] text-white font-sans">
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0b2e] via-[#0d0520] to-[#000000]" />
      <motion.div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none" style={{ y: y2 }}>
        <svg viewBox="0 0 600 600" className="w-full h-full animate-spin-slow">
           <circle cx="300" cy="300" r="250" fill="none" stroke="#d4af37" strokeWidth="0.5" />
           {/* 省略部分裝飾線條以保持簡潔 */}
        </svg>
      </motion.div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-12">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, duration: 0.8 }}>
              {/* ✅ 使用宋體 (font-serif) 展示標題 */}
              <h1 className="text-5xl mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-cyan-300 to-purple-300 font-bold font-serif tracking-wide drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]">
                {tCommon('appName')}
              </h1>
              <p className="text-cyan-200/70 tracking-[0.2em] text-sm uppercase">
                {tCommon('slogan')}
              </p>
            </motion.div>
          </div>

          <div className="relative rounded-2xl backdrop-blur-xl bg-purple-950/20 border border-purple-500/30 p-8 shadow-2xl">
            <div className="absolute inset-0 rounded-2xl border border-yellow-500/20 pointer-events-none" />
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="relative flex gap-2 p-1 bg-black/40 rounded-lg border border-purple-500/20">
                <motion.div
                  className="absolute h-[calc(100%-8px)] rounded-md bg-gradient-to-r from-cyan-900/50 to-purple-900/50 border border-cyan-500/30"
                  initial={false}
                  animate={{ x: mode === 'phone' ? 4 : '100%', width: 'calc(50% - 8px)' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
                <button type="button" onClick={() => setMode('phone')} className={`relative z-10 flex-1 py-2 rounded-md transition-colors flex items-center justify-center gap-2 text-sm ${mode === 'phone' ? 'text-cyan-200' : 'text-purple-300/50'}`}>
                  <Smartphone className="w-4 h-4" /> {t('tabPhone')}
                </button>
                <button type="button" onClick={() => setMode('email')} className={`relative z-10 flex-1 py-2 rounded-md transition-colors flex items-center justify-center gap-2 text-sm ${mode === 'email' ? 'text-cyan-200' : 'text-purple-300/50'}`}>
                  <Mail className="w-4 h-4" /> {t('tabEmail')}
                </button>
              </div>

              <div className="relative group">
                <Input
                  placeholder="请输入唯一用户名"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="bg-transparent border-0 border-b-2 border-purple-500/30 rounded-none text-purple-100 placeholder:text-purple-400/30 focus-visible:ring-0 focus-visible:border-cyan-400 h-12 text-lg px-0 transition-colors"
                />
              </div>

              <div className="relative group">
                <Input
                  placeholder={mode === 'phone' ? t('placeholderPhone') : t('placeholderEmail')}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  onFocus={() => setIsFocusedContact(true)}
                  onBlur={() => setIsFocusedContact(false)}
                  className="bg-transparent border-0 border-b-2 border-purple-500/30 rounded-none text-purple-100 placeholder:text-purple-400/30 focus-visible:ring-0 focus-visible:border-cyan-400 h-12 text-lg px-0 transition-colors"
                />
                {isFocusedContact && <motion.div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" layoutId="inputGlow" />}
              </div>

              <div className="flex gap-4 items-end">
                <div className="relative flex-1 group">
                  <Input
                    type="text"
                    placeholder={t('placeholderCode')}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onFocus={() => setIsFocusedCode(true)}
                    onBlur={() => setIsFocusedCode(false)}
                    className="bg-transparent border-0 border-b-2 border-purple-500/30 rounded-none text-purple-100 placeholder:text-purple-400/30 focus-visible:ring-0 focus-visible:border-cyan-400 h-12 text-lg px-0 transition-colors"
                  />
                  {isFocusedCode && <motion.div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" layoutId="inputGlow2" />}
                </div>
                <Button type="button" onClick={handleSendCode} disabled={!contact || countdown > 0 || isLoading} variant="ghost" className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 disabled:opacity-30 border-b-2 border-transparent rounded-none px-2 h-12">
                  {countdown > 0 ? `${countdown}s` : t('btnCode')}
                </Button>
              </div>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button type="submit" disabled={isLoading} className="w-full relative overflow-hidden bg-gradient-to-r from-purple-600 via-cyan-600 to-purple-600 hover:from-purple-500 hover:via-cyan-500 hover:to-purple-500 text-white py-6 rounded-xl shadow-[0_0_20px_rgba(124,58,237,0.4)] border border-white/10 transition-all duration-500 bg-[length:200%_auto] hover:bg-[position:right_center]">
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span className="relative z-10 flex items-center justify-center gap-3 tracking-widest text-lg font-bold">{t('btnLogin')} ⚯</span>}
                </Button>
              </motion.div>
            </form>
          </div>

          <div className="text-center mt-8">
            <p className="text-purple-300/30 text-xs">
              {t('footer')}
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
