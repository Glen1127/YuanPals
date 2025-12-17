"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl'; // ✅ 引入
import { motion } from "motion/react";
import { Sparkles, User, BookOpen, Calendar, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { TarotCard, TarotCardProps } from "@/components/TarotCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/stage0`;

// 保持原有接口定义
interface FateCardData {
  title: string;
  roleName: string;
  element: string;
  summary: string;
  rarity: string;
}

const elementColors: Record<string, string> = {
  "火": "text-red-400", "Fire": "text-red-400",
  "水": "text-blue-400", "Water": "text-blue-400",
  "木": "text-emerald-400", "Wood": "text-emerald-400",
  "金": "text-yellow-200", "Metal": "text-yellow-200",
  "土": "text-amber-400", "Earth": "text-amber-400"
};

export default function SummoningScreen() {
  const t = useTranslations('Onboarding'); // ✅ 加载 Onboarding 命名空间
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [roleName, setRoleName] = useState("");
  const [sourceWork, setSourceWork] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [personality, setPersonality] = useState("");

  const [fateCard, setFateCard] = useState<TarotCardProps['data'] | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const storedUid = localStorage.getItem("uid");
    if (storedUid) setUid(storedUid);
    else router.push("/login");
  }, [router]);

  useEffect(() => {
    if (fateCard) {
      const timer = setTimeout(() => setIsRevealed(true), 800);
      return () => clearTimeout(timer);
    }
  }, [fateCard]);

  const handleSummon = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawDate = dateInputRef.current?.value || birthDate;

    if (!roleName || !sourceWork || !rawDate) {
      toast.warning("Info Missing", { description: "Please fill all fields." });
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
          birthDate: rawDate,
          personality
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setFateCard(data.card);
      toast.success(t('toastSuccess')); // ✅ 国际化 Toast
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(t('toastFail'), { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  if (fateCard) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-background">
        <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-slow" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse-slow" />
        </div>

        <div className="relative z-10 w-full max-w-md">
           <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mb-8">
              <h2 className="text-primary/70 mb-2 text-lg tracking-widest uppercase font-serif">Destiny Manifests</h2>
           </motion.div>

           <div className="perspective-1000">
             <motion.div
               className="relative w-full aspect-[2/3] max-w-xs mx-auto transform-style-3d"
               initial={{ rotateY: 180, scale: 0.8 }}
               animate={{ rotateY: isRevealed ? 0 : 180, scale: isRevealed ? 1 : 0.8 }}
               transition={{ duration: 1, ease: "easeOut" }}
               style={{ transformStyle: "preserve-3d" }}
             >
                <div className="absolute inset-0 backface-hidden">
                    <TarotCard data={fateCard} index={0} />
                </div>
                <div className="absolute inset-0 backface-hidden bg-card rounded-xl border-2 border-primary/30 flex items-center justify-center" style={{ transform: "rotateY(180deg)" }}>
                     <div className="w-32 h-32 border border-primary/20 rounded-full flex items-center justify-center animate-spin-slow">
                        <Sparkles className="w-12 h-12 text-primary/50" />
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
              <Button onClick={() => router.push('/dashboard')} className="w-full bg-gradient-to-r from-accent to-yellow-600 text-background font-bold h-12 shadow-lg">
                 Next Stage <ArrowRight className="ml-2 w-4 h-4"/>
              </Button>
           </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-background text-foreground font-sans">
       <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
         <motion.div animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: "linear" }}>
            <svg width="600" height="600" viewBox="0 0 600 600">
               <circle cx="300" cy="300" r="250" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4"/>
            </svg>
         </motion.div>
       </div>

       <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-md">
          <div className="text-center mb-10">
             <h1 className="text-4xl mb-2 text-transparent bg-clip-text bg-gradient-to-r from-primary via-white to-primary font-bold font-serif tracking-widest">
                {t('title')} {/* ✅ 国际化 */}
             </h1>
             <p className="text-muted-foreground text-xs uppercase tracking-[0.3em]">{t('subtitle')}</p>
          </div>

          <form onSubmit={handleSummon} className="space-y-6 backdrop-blur-sm p-6 rounded-2xl border border-border bg-card/30">
             <div className="space-y-2">
                <label className="text-xs text-accent/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <User className="w-3 h-3"/> {t('labelName')}
                </label>
                <Input value={roleName} onChange={e => setRoleName(e.target.value)} className="bg-background/50 border-border h-12 focus:border-accent" />
             </div>

             <div className="space-y-2">
                <label className="text-xs text-accent/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <BookOpen className="w-3 h-3"/> {t('labelSource')}
                </label>
                <Input value={sourceWork} onChange={e => setSourceWork(e.target.value)} className="bg-background/50 border-border h-12 focus:border-accent" />
             </div>

             <div className="space-y-2">
                <label className="text-xs text-accent/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <Calendar className="w-3 h-3"/> {t('labelBirthday')}
                </label>
                <input 
                    ref={dateInputRef}
                    type="date" 
                    required
                    style={{ colorScheme: "dark" }}
                    className="w-full bg-background/50 border border-border rounded-md h-12 px-3 text-foreground focus:outline-none focus:border-accent"
                    onChange={e => setBirthDate(e.target.value)} 
                />
             </div>
             
             <div className="space-y-2">
                <label className="text-xs text-accent/80 uppercase tracking-wider block mb-1 flex items-center gap-2">
                   <Sparkles className="w-3 h-3"/> {t('labelPersonality')}
                </label>
                <Input value={personality} onChange={e => setPersonality(e.target.value)} className="bg-background/50 border-border h-12 focus:border-accent" />
             </div>

             <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-accent to-yellow-600 text-background font-bold h-12 shadow-lg mt-4">
                {isLoading ? <Loader2 className="animate-spin" /> : t('btnSummon')}
             </Button>
          </form>
       </motion.div>
    </div>
  );
}