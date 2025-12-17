"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl'; // ✅ 注入灵魂
import { 
  User, Shield, Zap, Star, MessageCircle, Layers, Gem, 
  Flame, Droplet, Leaf, Mountain, Sparkles, LucideIcon 
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = `${API_URL}/user`;

const ELEMENT_THEMES: Record<string, { color: string, icon: LucideIcon, glow: string }> = {
  "火": { color: "text-red-400", icon: Flame, glow: "shadow-red-500/20" },
  "水": { color: "text-blue-400", icon: Droplet, glow: "shadow-blue-500/20" },
  "木": { color: "text-emerald-400", icon: Leaf, glow: "shadow-emerald-500/20" },
  "金": { color: "text-yellow-200", icon: Gem, glow: "shadow-yellow-500/20" },
  "土": { color: "text-amber-400", icon: Mountain, glow: "shadow-amber-500/20" },
};

export default function Dashboard() {
  const t = useTranslations('Dashboard'); // ✅ 加载翻译
  const router = useRouter();
  const [userName, setUserName] = useState("Traveler");
  const [stage, setStage] = useState<number>(0); 
  const [roleName, setRoleName] = useState("Destined One");
  const [dailyFate, setDailyFate] = useState<{ element: string; advice: string } | null>(null);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }

    fetch(`${API_BASE}/status?uid=${uid}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) return;
        setUserName(data.nickname || "Traveler");
        setStage(data.stage);
        if (data.roleName) setRoleName(data.roleName);
        if (data.dailyFate) setDailyFate(data.dailyFate);
      })
      .catch(err => console.error(err));
  }, [router]);

  const handleAction = () => {
    if (stage === 0) router.push("/onboarding");
    else if (stage === 1) router.push("/stage1");
    else router.push("/chat");
  };

  const theme = dailyFate && ELEMENT_THEMES[dailyFate.element] 
    ? ELEMENT_THEMES[dailyFate.element] 
    : { color: "text-primary", icon: Sparkles, glow: "shadow-primary/20" };

  const FateIcon = theme.icon;

  return (
    <div className="min-h-screen w-full bg-background text-foreground relative overflow-x-hidden">
      
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/10 to-transparent opacity-50" />
        <motion.div 
          className="absolute -top-1/2 -right-1/2 w-[100vw] h-[100vw] bg-secondary/5 rounded-full blur-[100px]" 
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
      </div>

      <div className="max-w-md mx-auto md:max-w-4xl p-4 md:p-8 relative z-10 space-y-6">
        
        <header className="flex justify-between items-start pt-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary via-purple-200 to-secondary bg-clip-text text-transparent font-serif">
              {t('title')}
            </h1>
            <p className="text-xs text-muted-foreground font-mono tracking-wide flex items-center gap-2">
              {t('subtitle')}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => router.push('/gacha')} className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-accent active:scale-95 transition shadow-lg">
              <Gem className="w-4 h-4 text-purple-400" />
            </button>
            <button onClick={() => router.push('/cards')} className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-accent active:scale-95 transition shadow-lg">
              <Layers className="w-5 h-5 text-amber-400" />
            </button>
            <div className="h-10 w-10 rounded-full bg-card border border-border flex items-center justify-center shadow-lg">
              <User className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </header>

        <div className="py-2">
          <h2 className="text-lg text-foreground/90">
            {t('welcome')}<span className="font-bold">{userName}</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-1 italic flex items-center gap-2">
             {dailyFate ? (
                 <>
                    <FateIcon className={`w-4 h-4 ${theme.color}`} />
                    {dailyFate.advice}
                 </>
             ) : t('analyzing')}
          </p>
        </div>

        <Card className="bg-card/50 backdrop-blur-md border-border border shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-secondary opacity-80" />
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-1.5 px-2 py-1 bg-accent/50 text-[10px] font-bold uppercase tracking-wider rounded border border-border text-foreground/80">
                {t('missionTag')}
              </span>
            </div>
            
            {stage === 2 ? (
              <>
                <CardTitle className="text-xl text-foreground">{t('stage2_title')}</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">{t('stage2_desc')}</CardDescription>
              </>
            ) : stage === 1 ? (
              <>
                <CardTitle className="text-xl text-foreground">{t('stage1_title')}</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">{t('stage1_desc')}</CardDescription>
              </>
            ) : (
              <>
                <CardTitle className="text-xl text-foreground">{t('stage0_title')}</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">{t('stage0_desc')}</CardDescription>
              </>
            )}
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleAction}
              className={`w-full font-bold h-12 shadow-lg active:scale-[0.98] transition-all bg-gradient-to-r
                ${stage === 2 ? "from-primary to-purple-600 hover:opacity-90" : "from-amber-600 to-orange-600 hover:opacity-90"}
                text-white border-0`}
            >
              {stage === 2 ? (
                <> <MessageCircle className="w-4 h-4 mr-2" /> {t('btnChat')} </>
              ) : (
                <> <Sparkles className="w-4 h-4 mr-2" /> {t('btnContinue')} </>
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-card/40 border border-border rounded-xl p-4 flex items-center justify-between backdrop-blur-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Star className="w-3 h-3 text-purple-400" /> {t('statsDrift')}
              </p>
              <div className="text-xl font-bold font-mono text-foreground">0.0%</div>
            </div>
          </div>
          
          <div className="bg-card/40 border border-border rounded-xl p-4 flex items-center justify-between backdrop-blur-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Shield className="w-3 h-3 text-teal-400" /> {t('statsBond')}
              </p>
              <div className="text-xl font-bold font-mono text-foreground">Lv. {stage}</div>
            </div>
          </div>

          <div className={`bg-gradient-to-br from-card to-accent/20 border border-border rounded-xl p-4 flex items-center justify-between relative overflow-hidden ${theme.glow}`}>
            <div className="relative z-10">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Zap className={`w-3 h-3 ${theme.color}`} /> {t('statsFate')}
              </p>
              <div className="text-xl font-bold text-foreground flex items-center gap-2">
                  {dailyFate ? `${dailyFate.element}旺` : "???"}
              </div>
            </div>
            <FateIcon className={`w-8 h-8 opacity-20 absolute right-4 bottom-4 ${theme.color}`} />
          </div>
        </div>
      </div>
    </div>
  );
}