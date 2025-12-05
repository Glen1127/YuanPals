"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Layers, Sparkles } from "lucide-react";
import { TarotCard, TarotCardProps } from "@/components/TarotCard";
import { EmptyGallery } from "@/components/EmptyGallery";

//const API_BASE = "http://127.0.0.1:5000/api";
// 如果有環境變量（線上）就用環境變量，否則（本地）用 localhost
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";

export default function FateGallery() {
  const router = useRouter();
  // 直接复用 TarotCardProps 里的类型
  const [cards, setCards] = useState<TarotCardProps['data'][]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }

    fetch(`${API_BASE}/user/cards?uid=${uid}`)
      .then(res => res.json())
      .then(data => {
        if (data.cards) setCards(data.cards);
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  return (
    <div className="min-h-screen w-full bg-[#05050a] text-slate-100 p-4 pb-20 relative overflow-x-hidden">
      
      {/* 1. 动态背景 (Cyber-Void) */}
      <div className="fixed inset-0 pointer-events-none">
         <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[120px]" />
         <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-blue-900/10 rounded-full blur-[100px]" />
      </div>

      {/* 2. Header */}
      <div className="relative z-10 flex items-center justify-between mb-8 pt-4 px-2">
        <button 
          onClick={() => router.push('/dashboard')} 
          className="p-2 -ml-2 rounded-full hover:bg-white/5 active:scale-95 transition-all text-slate-400"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        
        <div className="flex flex-col items-center">
            <h1 className="text-lg font-bold flex items-center gap-2 tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-200 to-cyan-200">
                <Sparkles className="w-4 h-4 text-yellow-400" /> 
                命运图鉴
            </h1>
            <p className="text-[10px] text-slate-500 font-mono mt-1">
               COLLECTED: {cards.length} / ∞
            </p>
        </div>
        
        <div className="w-8" /> {/* 占位符保持居中 */}
      </div>

      {/* 3. Card Grid */}
      <div className="relative z-10">
        {isLoading ? (
           <div className="text-center text-slate-600 pt-20">加载星图中...</div>
        ) : cards.length > 0 ? (
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {cards.map((card, index) => (
                <TarotCard key={card.id} data={card} index={index} />
              ))}
           </div>
        ) : (
           <EmptyGallery />
        )}
      </div>

    </div>
  );
}