"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Calendar, Clock, Loader2, ArrowRight, HeartHandshake, Infinity } from "lucide-react";
import { Button } from "@/components/ui/button";
// ✅ 修复：补回了 Label 组件的引用
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";

//const API_BASE = "http://127.0.0.1:5000/api/stage1";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/stage1`;
interface BondCardData {
  title: string;
  bondName: string;
  userElement: string;
  roleElement: string;
  summary: string;
  rarity: string;
}

export default function Stage1Binding() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [uid, setUid] = useState<string | null>(null);

  const dateInputRef = useRef<HTMLInputElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);

  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  
  const [bondResult, setBondResult] = useState<BondCardData | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const storedUid = localStorage.getItem("uid");
    if (storedUid) {
      setUid(storedUid);
    } else {
      toast.error("灵力链接丢失", { description: "请重新登录。" });
      router.push("/login");
    }
  }, [router]);

  // 处理分数动画
  useEffect(() => {
    if (bondResult) {
      let baseScore = 60;
      if (bondResult.rarity === "SSR") baseScore = 95;
      else if (bondResult.rarity === "SR") baseScore = 85;
      else baseScore = 70;
      
      const target = baseScore + Math.floor(Math.random() * 5);
      
      const duration = 2000;
      const steps = 60;
      const increment = target / steps;
      let current = 0;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          setScore(target);
          clearInterval(timer);
        } else {
          setScore(Math.floor(current));
        }
      }, duration / steps);
      return () => clearInterval(timer);
    }
  }, [bondResult]);

  const handleBind = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawDate = dateInputRef.current?.value || birthDate;
    const rawTime = timeInputRef.current?.value || "12:00";

    if (!rawDate) {
      toast.warning("星轨未定", { description: "请选择你的诞生日。" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          birthDate: rawDate,
          birthTime: rawTime
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "绑定失败");

      setBondResult(data.data.card);
      toast.success("星缘缔结成功！");

    } catch (error) {
      const msg = error instanceof Error ? error.message : "未知错误";
      toast.error("仪式中断", { description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnterWorld = () => {
    router.push("/dashboard");
  };

  // --- 视图 A: 结果展示 ---
  if (bondResult) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-black text-white">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-blue-900/20 rounded-full blur-[100px] animate-pulse-slow" />
          <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-yellow-900/20 rounded-full blur-[100px] animate-pulse-slow" />
        </div>

        <div className="relative z-10 w-full max-w-md animate-in zoom-in duration-700">
          <div className="text-center mb-12">
            <h2 className="text-4xl mb-3 font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-yellow-200 to-blue-300">
              Destiny Revealed
            </h2>
            <p className="text-blue-200/70 text-sm tracking-widest uppercase">
              Fate Resonance Calculation
            </p>
          </div>

          {/* Score Circle */}
          <div className="relative w-64 h-64 mx-auto mb-12">
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="128" cy="128" r="110" fill="none" stroke="rgba(59, 130, 246, 0.2)" strokeWidth="8" />
              <circle
                cx="128" cy="128" r="110" fill="none"
                stroke="url(#scoreGradient)"
                strokeWidth="8"
                strokeLinecap="round"
                style={{ 
                    strokeDasharray: 2 * Math.PI * 110,
                    strokeDashoffset: 2 * Math.PI * 110 * (1 - score / 100),
                    transition: "stroke-dashoffset 0.5s ease-out"
                }}
              />
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-center animate-in fade-in duration-1000">
                <div className="text-6xl mb-2 font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-purple-300 to-yellow-300 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
                  {score}%
                </div>
                <div className="text-blue-200/50 text-xs tracking-widest uppercase">Compatibility</div>
              </div>
            </div>
          </div>

          {/* Result Tag */}
          <div className="text-center mb-8 animate-in slide-in-from-bottom-4 duration-700 delay-200">
            <div className="inline-block px-8 py-4 bg-gradient-to-r from-blue-950/50 via-purple-950/50 to-blue-950/50 border border-yellow-500/30 rounded-full backdrop-blur-sm">
              <div className="flex items-center gap-3 text-lg">
                <span className="text-yellow-300 font-bold">{bondResult.bondName}</span>
                <span className="text-yellow-500/50">•</span>
                <span className="text-yellow-200/70 text-sm">{bondResult.rarity}</span>
              </div>
            </div>
          </div>

          {/* Narrative */}
          <div className="text-center mb-10 px-4 animate-in slide-in-from-bottom-4 duration-700 delay-300">
             <p className="text-sm text-slate-300 italic leading-relaxed opacity-80">
                &quot;{bondResult.summary}&quot;
             </p>
          </div>

          <div className="animate-in slide-in-from-bottom-4 duration-700 delay-500">
            <Button
              onClick={handleEnterWorld}
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-blue-600/80 to-blue-700/80 hover:from-blue-600 hover:to-blue-700 text-blue-100 border border-blue-400/30 shadow-[0_0_30px_rgba(59,130,246,0.3)]"
            >
              开启世界线 (Enter World)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --- 视图 B: 输入表单 ---
  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-black text-white">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-blue-900/20 rounded-full blur-[100px] animate-pulse-slow" />
        <div className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-purple-900/20 rounded-full blur-[100px] animate-pulse-slow" />
        
        <svg className="absolute inset-0 w-full h-full opacity-30">
            <line x1="30%" y1="40%" x2="70%" y2="60%" stroke="url(#lineGradient)" strokeWidth="1" strokeDasharray="5,5" />
            <defs>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
            </defs>
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-md animate-in zoom-in duration-700">
        <div className="text-center mb-12">
          <h1 className="text-4xl mb-3 font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300 drop-shadow-lg">
            The Binding
          </h1>
          <p className="text-blue-200/60 text-sm tracking-widest uppercase">
            Two souls connected by fate
          </p>
        </div>

        <form onSubmit={handleBind} className="space-y-8">
          <div className="space-y-2">
            <Label className="text-purple-200/80 text-center block uppercase tracking-wider text-xs">Your Birthday</Label>
            <input
              ref={dateInputRef}
              type="date"
              required
              style={{ colorScheme: "dark" }}
              className="w-full bg-slate-900/50 border-b border-purple-500/30 text-center text-2xl py-4 text-white focus:outline-none focus:border-purple-400 transition-colors appearance-none rounded-t-lg backdrop-blur-sm"
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-purple-200/80 text-center block uppercase tracking-wider text-xs">Birth Time (Optional)</Label>
            <input
              ref={timeInputRef}
              type="time"
              style={{ colorScheme: "dark" }}
              className="w-full bg-slate-900/50 border-b border-purple-500/30 text-center text-2xl py-4 text-white focus:outline-none focus:border-purple-400 transition-colors appearance-none rounded-t-lg backdrop-blur-sm"
              onChange={(e) => setBirthTime(e.target.value)}
            />
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-14 mt-8 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-500 hover:via-purple-500 hover:to-pink-500 text-white font-bold shadow-[0_0_30px_rgba(168,85,247,0.4)] transition-all hover:scale-[1.02] rounded-xl"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span className="flex items-center justify-center gap-2 tracking-widest">
                SEAL THE BOND <Sparkles className="w-4 h-4" />
              </span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}