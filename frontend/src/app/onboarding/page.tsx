"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Sparkles, User, BookOpen, Calendar, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

//const API_BASE = "http://127.0.0.1:5000/api/stage0";
// 如果有環境變量（線上）就用環境變量，否則（本地）用 localhost
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/stage0`;

interface FateCardData {
  title: string;
  roleName: string;
  element: string; // "Fire", "Water", etc.
  summary: string;
  rarity: string;
}

// ✅ 核心修复：把这个对象补回来，否则下方渲染会报错
const elementColors: Record<string, string> = {
  "火": "text-red-400", "Fire": "text-red-400",
  "水": "text-blue-400", "Water": "text-blue-400",
  "木": "text-emerald-400", "Wood": "text-emerald-400",
  "金": "text-yellow-200", "Metal": "text-yellow-200",
  "土": "text-amber-400", "Earth": "text-amber-400"
};

export default function SummoningScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [pureChat, setPureChat] = useState(true);
  
  // Form
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [roleName, setRoleName] = useState("");
  const [sourceWork, setSourceWork] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [personality, setPersonality] = useState("");

  // Reveal Animation State
  const [fateCard, setFateCard] = useState<FateCardData | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const storedUid = localStorage.getItem("uid");
    if (storedUid) setUid(storedUid);
    else router.push("/login");
  }, [router]);

  // 拉取特性开关，决定是否需要命理信息
  useEffect(() => {
    fetch(`${API_BASE}/admin/feature-flags`, { cache: "no-store" })
      .then(res => res.json())
      .then(data => {
        const flags = data.flags || [];
        const pure = flags.find((f: any) => f.key === "PURE_CHAT")?.value ?? true;
        setPureChat(pure);
      })
      .catch(() => {});
  }, []);

  // 卡片生成后自动翻转
  useEffect(() => {
    if (fateCard) {
      const timer = setTimeout(() => setIsRevealed(true), 800);
      return () => clearTimeout(timer);
    }
  }, [fateCard]);

  const handleSummon = async (e: React.FormEvent) => {
    e.preventDefault();
    // Safari 兼容：优先读取 Ref
    const rawDate = dateInputRef.current?.value || birthDate;

    if (!roleName || !sourceWork || (!rawDate && !pureChat)) {
      toast.warning("仪式未完成", { description: pureChat ? "请填写角色名和来源。" : "请补全角色信息。" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/summon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          name: roleName,
          sourceWork,
          birthDate: rawDate || null,
          personality
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.card) {
        setFateCard(data.card);
        toast.success("星灵响应召唤");
      } else {
        toast.success("角色绑定成功");
        router.push("/dashboard");
      }
    } catch (error) {
      // 类型守卫
      const message = error instanceof Error ? error.message : "未知错误";
      toast.error("仪式中断", { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  // --- 视图 A: 卡片揭示动画 (FateCardReveal) ---
  if (fateCard) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-[#0a0e27]">
        {/* Background Effects */}
        <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl animate-pulse-slow" />
        </div>

        <div className="relative z-10 w-full max-w-md">
           <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mb-8">
              <h2 className="text-blue-200/70 mb-2 text-lg tracking-widest uppercase">Destiny Manifests</h2>
              <p className="text-yellow-300/60 font-serif italic">The Fate Card Reveals...</p>
           </motion.div>

           <div className="perspective-1000">
             <motion.div
               className="relative w-full aspect-[2/3] max-w-xs mx-auto transform-style-3d"
               initial={{ rotateY: 180, scale: 0.8 }}
               animate={{ rotateY: isRevealed ? 0 : 180, scale: isRevealed ? 1 : 0.8 }}
               transition={{ duration: 1, ease: "easeOut" }}
               style={{ transformStyle: "preserve-3d" }}
             >
                {/* 正面 (Front) */}
                <div className="absolute inset-0 backface-hidden bg-gradient-to-b from-blue-950/90 to-blue-900/90 rounded-2xl border-2 border-yellow-500/40 shadow-2xl overflow-hidden flex flex-col">
                    <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />
                    
                    <div className="p-6 h-full flex flex-col items-center">
                        <h3 className="text-2xl font-bold text-yellow-300 tracking-wider mb-4 font-serif">{fateCard.roleName}</h3>
                        
                        <div className="w-full aspect-square rounded-lg border border-yellow-500/20 bg-black/20 mb-4 overflow-hidden relative">
                            {/* 五行图腾 */}
                            <div className="absolute inset-0 flex items-center justify-center text-9xl opacity-20 select-none">
                                {fateCard.element}
                            </div>
                        </div>

                        <div className="space-y-3 text-center w-full">
                            <div className="flex items-center justify-center gap-2">
                                <div className="h-px w-8 bg-yellow-500/30" />
                                <span className={`text-sm tracking-wide ${elementColors[fateCard.element] || 'text-yellow-100'}`}>
                                    {fateCard.element} Element
                                </span>
                                <div className="h-px w-8 bg-yellow-500/30" />
                            </div>
                            <p className="text-xs text-blue-200/80 italic leading-relaxed line-clamp-3">
                                &quot;{fateCard.summary}&quot;
                            </p>
                        </div>
                    </div>
                </div>

                {/* 背面 (Back) */}
                <div className="absolute inset-0 backface-hidden bg-[#1a1a2e] rounded-2xl border-2 border-blue-500/30 flex items-center justify-center" style={{ transform: "rotateY(180deg)" }}>
                     <div className="w-32 h-32 border border-blue-500/20 rounded-full flex items-center justify-center animate-spin-slow">
                        <Sparkles className="w-12 h-12 text-blue-400/50" />
                     </div>
                </div>
             </motion.div>
           </div>

           <motion.div 
             initial={{ opacity: 0 }} 
             animate={{ opacity: isRevealed ? 1 : 0 }} 
             transition={{ delay: 1.2 }}
             className="mt-10"
           >
              <Button onClick={() => router.push('/dashboard')} className="w-full bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 hover:to-yellow-400 text-blue-950 shadow-lg font-bold h-12">
                 Continue to Binding
              </Button>
           </motion.div>
        </div>
      </div>
    );
  }

  // --- 视图 B: 召唤表单 (SummoningScreen) ---
  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-[#0a0e27] text-white">
       {/* Animated Astrolabe Background */}
       <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
         <motion.div animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: "linear" }}>
            <svg width="600" height="600" viewBox="0 0 600 600">
               <circle cx="300" cy="300" r="250" fill="none" stroke="#d4af37" strokeWidth="1" strokeDasharray="4 4"/>
               <circle cx="300" cy="300" r="200" fill="none" stroke="#d4af37" strokeWidth="0.5"/>
               <path d="M300 50 L300 550 M50 300 L550 300" stroke="#d4af37" strokeWidth="0.5" />
            </svg>
         </motion.div>
       </div>

       <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-md">
          <div className="text-center mb-10">
             <h1 className="text-4xl mb-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-yellow-200 to-blue-300 font-bold tracking-widest mystical-glow">
                Stage 0: Summon
             </h1>
             <p className="text-blue-200/60 text-xs uppercase tracking-[0.3em]">Fate Matrix Initialization</p>
          </div>

          <form onSubmit={handleSummon} className="space-y-6 backdrop-blur-sm p-6 rounded-2xl border border-white/5">
             <div className="space-y-2">
                <label className="text-xs text-yellow-500/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <User className="w-3 h-3"/> Character Name
                </label>
                <Input value={roleName} onChange={e => setRoleName(e.target.value)} className="bg-blue-950/30 border-blue-500/30 text-white h-12 focus:border-yellow-500/50" placeholder="e.g. Frieren" />
             </div>

             <div className="space-y-2">
                <label className="text-xs text-yellow-500/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <BookOpen className="w-3 h-3"/> Origin World
                </label>
                <Input value={sourceWork} onChange={e => setSourceWork(e.target.value)} className="bg-blue-950/30 border-blue-500/30 text-white h-12 focus:border-yellow-500/50" placeholder="e.g. Jujutsu Kaisen" />
             </div>

             <div className="space-y-2">
                <label className="text-xs text-yellow-500/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <Calendar className="w-3 h-3"/> Birthday {pureChat && "(纯净模式可选)"}
                </label>
                <input 
                    ref={dateInputRef}
                    type="date" 
                    required={!pureChat}
                    style={{ colorScheme: "dark" }}
                    className="w-full bg-blue-950/30 border border-blue-500/30 rounded-md h-12 px-3 text-white focus:outline-none focus:border-yellow-500/50"
                    onChange={e => setBirthDate(e.target.value)} 
                />
             </div>
             
             <div className="space-y-2">
                <label className="text-xs text-yellow-500/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <Sparkles className="w-3 h-3"/> Personality
                </label>
                <Input value={personality} onChange={e => setPersonality(e.target.value)} className="bg-blue-950/30 border-blue-500/30 text-white h-12 focus:border-yellow-500/50" placeholder="Traits..." />
             </div>

             <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 hover:to-yellow-400 text-blue-950 font-bold h-12 shadow-lg shadow-yellow-500/20 mt-4">
                {isLoading ? <Loader2 className="animate-spin" /> : "SUMMON SOUL ✦"}
             </Button>
          </form>
       </motion.div>

       <style>{`
         .backface-hidden { backface-visibility: hidden; }
         .transform-style-3d { transform-style: preserve-3d; }
         .mystical-glow { filter: drop-shadow(0 0 15px rgba(234, 179, 8, 0.4)); }
       `}</style>
    </div>
  );
}
