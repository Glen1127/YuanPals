"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl';
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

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
  const t = useTranslations('Stage1'); // ✅ 引用 Stage1 命名空间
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
    if (storedUid) setUid(storedUid);
    else router.push("/login");
  }, [router]);

  // 跑分特效逻辑，保持不动
  useEffect(() => {
    if (bondResult) {
      let baseScore = 60;
      if (bondResult.rarity === "SSR") baseScore = 95;
      else if (bondResult.rarity === "SR") baseScore = 85;
      else baseScore = 70;
      
      const target = baseScore + Math.floor(Math.random() * 5);
      const increment = target / 60;
      let current = 0;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          setScore(target);
          clearInterval(timer);
        } else {
          setScore(Math.floor(current));
        }
      }, 2000 / 60);
      return () => clearInterval(timer);
    }
  }, [bondResult]);

  const handleBind = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawDate = dateInputRef.current?.value || birthDate;
    const rawTime = timeInputRef.current?.value || "12:00";

    if (!rawDate) {
      // ✅ 修复：使用 JSON 中的 Key
      toast.warning(t('toastMissingTitle'), { description: t('toastMissingDesc') });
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
      if (!res.ok) throw new Error(data.error);

      setBondResult(data.data.card);
      // ✅ 修复：使用 JSON 中的 Key
      toast.success(t('toastSuccess'));
    } catch (error) {
      const msg = error instanceof Error ? error.message : t('toastErrorDesc');
      // ✅ 修复：使用 JSON 中的 Key
      toast.error(t('toastErrorTitle'), { description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnterWorld = () => {
    router.push("/dashboard");
  };

  if (bondResult) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-background text-foreground">
        <div className="relative z-10 w-full max-w-md animate-in zoom-in duration-700">
          <div className="text-center mb-12">
            {/* ✅ 修复：使用 JSON 中的 Key */}
            <h2 className="text-4xl mb-3 font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-primary font-serif">
              {t('resultTitle')}
            </h2>
            <p className="text-muted-foreground text-sm tracking-widest uppercase">
              {t('resultSubtitle')}
            </p>
          </div>
          
          <div className="text-center mb-8 animate-in slide-in-from-bottom-4 duration-700 delay-200">
            <div className="inline-block px-8 py-4 bg-card/50 border border-accent/30 rounded-full backdrop-blur-sm">
              <div className="flex items-center gap-3 text-lg">
                <span className="text-accent font-bold">{bondResult.bondName}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-primary text-sm">{bondResult.rarity}</span>
              </div>
            </div>
          </div>
          <div className="text-center mb-10 px-4 animate-in slide-in-from-bottom-4 duration-700 delay-300">
             <p className="text-sm text-muted-foreground italic leading-relaxed">
                &quot;{bondResult.summary}&quot;
             </p>
          </div>
          <div className="animate-in slide-in-from-bottom-4 duration-700 delay-500">
            {/* ✅ 修复：使用 JSON 中的 Key */}
            <Button onClick={handleEnterWorld} className="w-full h-14 text-lg font-bold bg-gradient-to-r from-primary to-purple-600 text-white shadow-lg">
              {t('btnEnter')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden bg-background text-foreground font-sans">
      <div className="relative z-10 w-full max-w-md animate-in zoom-in duration-700">
        <div className="text-center mb-12">
          <h1 className="text-4xl mb-3 font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent drop-shadow-lg font-serif">
            {t('title')}
          </h1>
          <p className="text-muted-foreground text-sm tracking-widest uppercase">
            {t('subtitle')}
          </p>
        </div>

        <form onSubmit={handleBind} className="space-y-8">
          <div className="space-y-2">
            <Label className="text-primary/80 text-center block uppercase tracking-wider text-xs">{t('labelBirthday')}</Label>
            <input
              ref={dateInputRef}
              type="date"
              required
              style={{ colorScheme: "dark" }}
              className="w-full bg-card/50 border-b border-primary/30 text-center text-2xl py-4 text-foreground focus:outline-none focus:border-primary transition-colors appearance-none rounded-t-lg backdrop-blur-sm"
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-primary/80 text-center block uppercase tracking-wider text-xs">{t('labelTime')}</Label>
            <input
              ref={timeInputRef}
              type="time"
              style={{ colorScheme: "dark" }}
              className="w-full bg-card/50 border-b border-primary/30 text-center text-2xl py-4 text-foreground focus:outline-none focus:border-primary transition-colors appearance-none rounded-t-lg backdrop-blur-sm"
              onChange={(e) => setBirthTime(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full h-14 mt-8 bg-gradient-to-r from-primary to-accent text-background font-bold shadow-lg rounded-xl">
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span className="flex items-center justify-center gap-2 tracking-widest">{t('btnBind')} <Sparkles className="w-4 h-4" /></span>}
          </Button>
        </form>
      </div>
    </div>
  );
}