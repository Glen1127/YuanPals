"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Sparkles, Gem, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { TarotCard, TarotCardProps } from "@/components/TarotCard";

//const API_BASE = "http://127.0.0.1:5000/api";
// 如果有環境變量（線上）就用環境變量，否則（本地）用 localhost
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
export default function GachaRoom() {
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [newCard, setNewCard] = useState<TarotCardProps['data'] | null>(null);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }
    setBalance(1000); 
  }, [router]);

  const handleDraw = async () => {
    const uid = localStorage.getItem("uid");
    setIsDrawing(true);
    setNewCard(null);

    try {
      const res = await fetch(`${API_BASE}/gacha/draw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "灵石不足");

      setBalance(data.balance);
      
      setTimeout(() => {
          setNewCard({
              ...data.card,
              createdAt: new Date().toISOString()
          });
          setIsDrawing(false);
          toast.success("命运响应了你的召唤！");
      }, 2000);

    } catch (error) {
      // ✅ 修复：类型安全错误处理
      const msg = error instanceof Error ? error.message : "未知错误";
      toast.error("祈愿失败", { description: msg });
      setIsDrawing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative overflow-hidden">
       <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-slate-950 to-slate-950 z-0" />
       
       <div className="relative z-10 flex justify-between items-center p-4">
          <button onClick={() => router.push('/dashboard')} className="p-2 rounded-full hover:bg-white/10">
             <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-700">
             <Gem className="w-4 h-4 text-purple-400" />
             <span className="text-sm font-mono text-purple-200">{balance}</span>
          </div>
       </div>

       <div className="flex-1 relative z-10 flex flex-col items-center justify-center p-6">
          
          {isDrawing ? (
             <div className="text-center animate-pulse">
                <Sparkles className="w-24 h-24 text-purple-500 mx-auto mb-6 animate-spin-slow" />
                <p className="text-purple-200 text-lg tracking-widest">星辰汇聚中...</p>
             </div>
          ) : newCard ? (
             <div className="w-full max-w-sm animate-in zoom-in duration-500">
                <TarotCard data={newCard} index={0} />
                <div className="mt-8 flex justify-center">
                   <Button onClick={() => setNewCard(null)} className="bg-slate-800 hover:bg-slate-700">
                      再次祈愿 (-160)
                   </Button>
                </div>
             </div>
          ) : (
             <div className="text-center space-y-8">
                <div className="relative w-64 h-64 mx-auto">
                   <div className="absolute inset-0 border-2 border-purple-500/30 rounded-full animate-[spin_10s_linear_infinite]" />
                   <div className="absolute inset-4 border border-cyan-500/30 rounded-full animate-[spin_15s_linear_infinite_reverse]" />
                   <div className="absolute inset-0 flex items-center justify-center">
                      <Star className="w-16 h-16 text-purple-400 opacity-50" />
                   </div>
                </div>
                
                <div>
                   <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-cyan-300">
                      命运祈愿
                   </h2>
                   <p className="text-slate-500 text-sm mt-2">
                      消耗灵石，以此身灵力连接平行世界
                   </p>
                </div>

                <Button 
                   onClick={handleDraw}
                   className="w-64 h-14 text-lg font-bold bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 shadow-[0_0_30px_-5px_rgba(147,51,234,0.5)] transition-all hover:scale-105"
                >
                   祈愿一次 (160 <Gem className="w-4 h-4 ml-1 inline"/>)
                </Button>
             </div>
          )}

       </div>
    </div>
  );
}