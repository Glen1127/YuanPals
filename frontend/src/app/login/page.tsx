"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mail, Smartphone, Loader2 } from 'lucide-react';
import { toast } from "sonner";

//const API_BASE = "http://127.0.0.1:5000/api/auth";
// 如果有環境變量（線上）就用環境變量，否則（本地）用 localhost
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/auth`;
type LoginMode = 'phone' | 'email';

export default function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>('phone');
  const [contact, setContact] = useState('');
  const [code, setCode] = useState('');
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
      toast.error("目标缺失", { description: "请输入手机号或邮箱。" });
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
      if (!res.ok) throw new Error(data.error || "传输中断");

      toast.success("灵力传输成功", { description: "验证码已发送。" });
      setCountdown(60);
    } catch (error) {
      const message = error instanceof Error ? error.message : "未知错误";
      toast.error("仪式失败", { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact || !code) {
      toast.warning("触媒不足", { description: "请完整填写账号和验证码。" });
      return;
    }
    setIsLoading(true);
    try {
      const payload = mode === 'email' 
        ? { email: contact, code } 
        : { phone: contact, code };

      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "共鸣失败");

      toast.success("链接建立", { description: "欢迎来到 YuanPals。" });

      if (data.uid) localStorage.setItem("uid", data.uid);
      if (data.token) localStorage.setItem("token", data.token);

      if (data.isNewUser || !data.hasRole) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "未知错误";
      toast.error("拒绝访问", { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative min-h-screen overflow-hidden bg-[#0d0520] text-white">
      {/* 背景动画：星空与星盘 */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0b2e] via-[#0d0520] to-[#000000]" />
      <motion.div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none" style={{ y: y2 }}>
        <motion.svg
          width="600"
          height="600"
          viewBox="0 0 600 600"
          animate={{ rotate: 360 }}
          transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
        >
          <circle cx="300" cy="300" r="250" fill="none" stroke="#d4af37" strokeWidth="0.5" />
          <circle cx="300" cy="300" r="150" fill="none" stroke="#d4af37" strokeWidth="0.5" />
          {[...Array(12)].map((_, i) => (
             <line key={i} x1={300 + 100 * Math.cos((i*30-90)*Math.PI/180)} y1={300 + 100 * Math.sin((i*30-90)*Math.PI/180)} x2={300 + 250 * Math.cos((i*30-90)*Math.PI/180)} y2={300 + 250 * Math.sin((i*30-90)*Math.PI/180)} stroke="#d4af37" strokeWidth="0.5" />
          ))}
        </motion.svg>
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
              <h1 className="text-5xl mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-cyan-300 to-purple-300 font-bold tracking-wide drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]">
                YuanPals
              </h1>
              <p className="text-cyan-200/70 tracking-[0.2em] text-sm uppercase">Connect to your Destiny</p>
            </motion.div>
          </div>

          <div className="relative rounded-2xl backdrop-blur-xl bg-purple-950/20 border border-purple-500/30 p-8 shadow-2xl">
            <div className="absolute inset-0 rounded-2xl border border-yellow-500/20 pointer-events-none" />
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 切换 Tab */}
              <div className="relative flex gap-2 p-1 bg-black/40 rounded-lg border border-purple-500/20">
                <motion.div
                  className="absolute h-[calc(100%-8px)] rounded-md bg-gradient-to-r from-cyan-900/50 to-purple-900/50 border border-cyan-500/30"
                  initial={false}
                  animate={{ x: mode === 'phone' ? 4 : '100%', width: 'calc(50% - 8px)' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
                <button type="button" onClick={() => setMode('phone')} className={`relative z-10 flex-1 py-2 rounded-md transition-colors flex items-center justify-center gap-2 text-sm ${mode === 'phone' ? 'text-cyan-200' : 'text-purple-300/50'}`}>
                  <Smartphone className="w-4 h-4" /> 手机
                </button>
                <button type="button" onClick={() => setMode('email')} className={`relative z-10 flex-1 py-2 rounded-md transition-colors flex items-center justify-center gap-2 text-sm ${mode === 'email' ? 'text-cyan-200' : 'text-purple-300/50'}`}>
                  <Mail className="w-4 h-4" /> 邮箱
                </button>
              </div>

              {/* 账号输入 */}
              <div className="relative group">
                <Input
                  placeholder={mode === 'phone' ? '+86 138...' : 'name@example.com'}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  onFocus={() => setIsFocusedContact(true)}
                  onBlur={() => setIsFocusedContact(false)}
                  className="bg-transparent border-0 border-b-2 border-purple-500/30 rounded-none text-purple-100 placeholder:text-purple-400/30 focus-visible:ring-0 focus-visible:border-cyan-400 h-12 text-lg px-0 transition-colors"
                />
                {isFocusedContact && <motion.div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" layoutId="inputGlow" />}
              </div>

              {/* 验证码输入 */}
              <div className="flex gap-4 items-end">
                <div className="relative flex-1 group">
                  <Input
                    type="text"
                    placeholder="验证码"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onFocus={() => setIsFocusedCode(true)}
                    onBlur={() => setIsFocusedCode(false)}
                    className="bg-transparent border-0 border-b-2 border-purple-500/30 rounded-none text-purple-100 placeholder:text-purple-400/30 focus-visible:ring-0 focus-visible:border-cyan-400 h-12 text-lg px-0 transition-colors"
                  />
                  {isFocusedCode && <motion.div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" layoutId="inputGlow2" />}
                </div>
                <Button type="button" onClick={handleSendCode} disabled={!contact || countdown > 0 || isLoading} variant="ghost" className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 disabled:opacity-30 border-b-2 border-transparent rounded-none px-2 h-12">
                  {countdown > 0 ? `${countdown}s` : '获取验证码'}
                </Button>
              </div>

              {/* 登录按钮 */}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button type="submit" disabled={isLoading} className="w-full relative overflow-hidden bg-gradient-to-r from-purple-600 via-cyan-600 to-purple-600 hover:from-purple-500 hover:via-cyan-500 hover:to-purple-500 text-white py-6 rounded-xl shadow-[0_0_20px_rgba(124,58,237,0.4)] border border-white/10 transition-all duration-500 bg-[length:200%_auto] hover:bg-[position:right_center]">
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span className="relative z-10 flex items-center justify-center gap-3 tracking-widest text-lg font-bold">SUMMON <span className="text-cyan-200/80">登录</span> ⚯</span>}
                </Button>
              </motion.div>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}