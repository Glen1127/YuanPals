"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl'; // ✅
import { ChevronLeft, Sparkles, Gem, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { TarotCard, TarotCardProps } from "@/components/TarotCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/gacha`;

export default function GachaRoom() {
  const t = useTranslations('Gacha'); // ✅
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [newCard, setNewCard] = useState<TarotCardProps['data'] | null>(null);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }
    // TODO: 之后需要对接真实的余额接口
    setBalance(1000); 
  }, [router]);

  const handleDraw = async () => {
    const uid = localStorage.getItem("uid");
    setIsDrawing(true);
    setNewCard(null);

    try {
      const res = await fetch(`${API_BASE}/draw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Insufficient Stones");

      setBalance(data.balance);
      
      setTimeout(() => {
          setNewCard({
              ...data.card,
              createdAt: new Date().toISOString()
          });
          setIsDrawing(false);
          toast.success(t('title'), { description: "Fate responded." });
      }, 2000);

    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unknown Error";
      toast.error("Ritual Failed", { description: msg });
      setIsDrawing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden font-sans">
       <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background z-0" />
       
       <div className="relative z-10 flex justify-between items-center p-4">
          <button onClick={() => router.push('/dashboard')} className="p-2 rounded-full hover:bg-accent/10 transition-colors text-muted-foreground">
             <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2 bg-card/80 px-3 py-1.5 rounded-full border border-border shadow-sm">
             <Gem className="w-4 h-4 text-primary" />
             <span className="text-sm font-mono text-foreground">{balance}</span>
          </div>
       </div>

       <div className="flex-1 relative z-10 flex flex-col items-center justify-center p-6">
          
          {isDrawing ? (
             <div className="text-center animate-pulse">
                <Sparkles className="w-24 h-24 text-primary mx-auto mb-6 animate-spin-slow" />
                <p className="text-muted-foreground text-lg tracking-widest font-serif">{t('drawing')}</p>
             </div>
          ) : newCard ? (
             <div className="w-full max-w-sm animate-in zoom-in duration-500">
                <TarotCard data={newCard} index={0} />
                <div className="mt-8 flex justify-center">
                   <Button onClick={() => setNewCard(null)} className="bg-secondary hover:bg-secondary/80 text-secondary-foreground font-bold shadow-lg">
                      {t('btnAgain')} (-160)
                   </Button>
                </div>
             </div>
          ) : (
             <div className="text-center space-y-8">
                <div className="relative w-64 h-64 mx-auto">
                   <div className="absolute inset-0 border-2 border-primary/30 rounded-full animate-[spin_10s_linear_infinite]" />
                   <div className="absolute inset-4 border border-accent/30 rounded-full animate-[spin_15s_linear_infinite_reverse]" />
                   <div className="absolute inset-0 flex items-center justify-center">
                      <Star className="w-16 h-16 text-primary opacity-50 animate-pulse" />
                   </div>
                </div>
                
                <div>
                   <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent font-serif">
                      {t('title')}
                   </h2>
                   <p className="text-muted-foreground text-sm mt-2 tracking-wide">
                      {t('subtitle')}
                   </p>
                </div>

                <Button 
                   onClick={handleDraw}
                   className="w-64 h-14 text-lg font-bold bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg transition-all hover:scale-105 text-background"
                >
                   {t('btnDraw')} (160 <Gem className="w-4 h-4 ml-1 inline"/>)
                </Button>
             </div>
          )}

       </div>
    </div>
  );
}