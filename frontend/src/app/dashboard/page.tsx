"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { 
  User, Shield, Zap, Star, MessageCircle, Layers, Gem, 
  Flame, Droplet, Leaf, Mountain, Sparkles, LucideIcon 
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

//const API_BASE = "http://127.0.0.1:5000/api";
// 如果有環境變量（線上）就用環境變量，否則（本地）用 localhost
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";

// 使用全局變量色，不再硬編碼 slate
const ELEMENT_THEMES: Record<string, { color: string, icon: LucideIcon, glow: string }> = {
  "火": { color: "text-red-400", icon: Flame, glow: "shadow-red-500/20" },
  "水": { color: "text-blue-400", icon: Droplet, glow: "shadow-blue-500/20" },
  "木": { color: "text-emerald-400", icon: Leaf, glow: "shadow-emerald-500/20" },
  "金": { color: "text-yellow-200", icon: Gem, glow: "shadow-yellow-500/20" },
  "土": { color: "text-amber-400", icon: Mountain, glow: "shadow-amber-500/20" },
};

export default function Dashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState("旅行者");
  const [stage, setStage] = useState<number>(0); 
  const [roleName, setRoleName] = useState("命定之人");
  const [dailyFate, setDailyFate] = useState<{ element: string; advice: string } | null>(null);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }

    fetch(`${API_BASE}/user/status?uid=${uid}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) return;
        setUserName(data.nickname || "旅行者");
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
      
      {/* 統一的星空背景 (與 Login/Cards 保持一致) */}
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
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary via-purple-200 to-secondary bg-clip-text text-transparent">
              YuanPals
            </h1>
            <p className="text-xs text-muted-foreground font-mono tracking-wide flex items-center gap-2">
              TERMINAL V2.2 • {dailyFate ? `${dailyFate.element}氣當令` : "ANALYZING"}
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
            早安，<span className="font-bold">{userName}</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-1 italic flex items-center gap-2">
             {dailyFate ? (
                 <>
                    <FateIcon className={`w-4 h-4 ${theme.color}`} />
                    {dailyFate.advice}
                 </>
             ) : "正在觀測星象..."}
          </p>
        </div>

        {/* 核心任務卡 (Glassmorphism) */}
        <Card className="bg-card/50 backdrop-blur-md border-border border shadow-xl relative overflow-hidden group">
          <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-secondary opacity-80`} />
          
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="flex items-center gap-1.5 px-2 py-1 bg-accent/50 text-[10px] font-bold uppercase tracking-wider rounded border border-border text-foreground/80">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                Current Mission
              </span>
            </div>
            
            {stage === 2 ? (
              <>
                <CardTitle className="text-xl text-foreground">Stage 2: 命運共鳴</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">
                  你與 <span className="text-primary font-medium">{roleName}</span> 的羈絆已締結。<br/>
                  今日五行<b>{dailyFate?.element}</b>旺，這是增進羈絆的好時機。
                </CardDescription>
              </>
            ) : stage === 1 ? (
              <>
                <CardTitle className="text-xl text-foreground">Stage 1: 星緣綁定</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">
                  <b>{roleName}</b> 已就位。<br/>
                  請輸入你的生辰，計算你們的命理羈絆。
                </CardDescription>
              </>
            ) : (
              <>
                <CardTitle className="text-xl text-foreground">Stage 0: 星命召喚</CardTitle>
                <CardDescription className="text-muted-foreground text-sm leading-relaxed mt-1">
                  檢測到靈魂空缺。<br/>
                  請立即前往祭壇，召喚屬於你的命定角色。
                </CardDescription>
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
                <> <MessageCircle className="w-4 h-4 mr-2" /> 進入世界線 (Chat) </>
              ) : (
                <> <Sparkles className="w-4 h-4 mr-2" /> 繼續儀式 </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 數據概覽 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-card/40 border border-border rounded-xl p-4 flex items-center justify-between backdrop-blur-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Star className="w-3 h-3 text-purple-400" /> 靈力值 Drift
              </p>
              <div className="text-xl font-bold font-mono text-foreground">0.0%</div>
            </div>
            <div className="h-10 w-10 rounded-full border-2 border-border flex items-center justify-center bg-card">
               <div className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-pulse" />
            </div>
          </div>
          
          <div className="bg-card/40 border border-border rounded-xl p-4 flex items-center justify-between backdrop-blur-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Shield className="w-3 h-3 text-teal-400" /> 羈絆 Bond
              </p>
              <div className="text-xl font-bold font-mono text-foreground">Lv. {stage}</div>
            </div>
            <div className="text-[10px] text-muted-foreground px-2 py-0.5 bg-accent rounded border border-border">
              {stage === 2 ? "依附期" : "初識"}
            </div>
          </div>

          <div className={`bg-gradient-to-br from-card to-accent/20 border border-border rounded-xl p-4 flex items-center justify-between relative overflow-hidden ${theme.glow}`}>
            <div className="relative z-10">
              <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                <Zap className={`w-3 h-3 ${theme.color}`} /> 命理天氣
              </p>
              {dailyFate ? (
                <div className="text-xl font-bold text-foreground flex items-center gap-2">
                  {dailyFate.element}旺 <span className="text-xs font-normal opacity-70 border border-border rounded px-1">吉</span>
                </div>
              ) : (
                <div className="text-xl font-bold text-muted-foreground">???</div>
              )}
            </div>
            <FateIcon className={`w-8 h-8 opacity-20 absolute right-4 bottom-4 ${theme.color}`} />
          </div>
        </div>
      </div>
    </div>
  );
}