"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Send, Sparkles, ChevronLeft, Loader2, MoreVertical, Star, 
  Flame, Zap, Droplet, Hexagon, CloudRain, Sun, Volume2,
  Heart, Coffee, HelpCircle, Snowflake, Ghost, LucideIcon 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = API_URL; 
const STATIC_BASE = API_URL.replace('/api', '');

const EMOTION_CONFIG: Record<string, { icon: LucideIcon, color: string, bg: string, anim: string }> = {
  "[HAPPY]": { icon: Sun, color: "text-yellow-400", bg: "shadow-[0_0_15px_rgba(250,204,21,0.6)]", anim: "animate-[spin_6s_linear_infinite]" },
  "[ANGRY]": { icon: Flame, color: "text-red-500", bg: "drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]", anim: "animate-pulse" },
  "[SHOCK]": { icon: Zap, color: "text-purple-400", bg: "drop-shadow-[0_0_10px_rgba(192,132,252,0.9)]", anim: "animate-bounce" },
  "[SAD]": { icon: CloudRain, color: "text-blue-400", bg: "drop-shadow-[0_0_5px_rgba(96,165,250,0.5)]", anim: "animate-pulse" },
  "[THINK]": { icon: Hexagon, color: "text-emerald-400", bg: "shadow-[0_0_8px_rgba(52,211,153,0.4)]", anim: "animate-[spin_3s_linear_infinite]" },
  "[FIGHT]": { icon: Star, color: "text-orange-500", bg: "drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]", anim: "animate-ping" },
  "[LOVE]": { icon: Heart, color: "text-pink-500", bg: "drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]", anim: "animate-pulse" },
  "[TIRED]": { icon: Coffee, color: "text-stone-400", bg: "opacity-80", anim: "animate-pulse" },
  "[CONFUSED]": { icon: HelpCircle, color: "text-amber-300", bg: "rotate-12", anim: "animate-bounce" },
  "[SERIOUS]": { icon: Snowflake, color: "text-cyan-200", bg: "drop-shadow-[0_0_10px_rgba(165,243,252,0.6)]", anim: "animate-[spin_10s_linear_infinite]" },
  "[PLAYFUL]": { icon: Ghost, color: "text-fuchsia-400", bg: "drop-shadow-[0_0_8px_rgba(232,121,249,0.6)]", anim: "animate-bounce" }
};

interface Message {
  id: string;
  sender: "USER" | "AI";
  content: string;
  createdAt?: string;
}

interface EventCard {
  title: string;
  content: string;
  route: string;
  rarity: string;
  audioUrl?: string;
}

export default function ChatRoom() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [roleName, setRoleName] = useState("TA");
  
  const [drift, setDrift] = useState(0);
  const [maxDrift, setMaxDrift] = useState(50);
  const [eventCard, setEventCard] = useState<EventCard | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const [lastEmotion, setLastEmotion] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const uid = localStorage.getItem("uid");
    if (!uid) { router.push("/login"); return; }

    fetch(`${API_BASE}/user/status?uid=${uid}`)
      .then(res => res.json())
      .then(data => { if (data.roleName) setRoleName(data.roleName); });

    fetch(`${API_BASE}/chat/history?uid=${uid}`)
      .then(res => res.json())
      .then(data => { if (data.messages) setMessages(data.messages); });
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (eventCard && eventCard.audioUrl) {
      const audioSrc = eventCard.audioUrl.startsWith('http') 
        ? eventCard.audioUrl 
        : `${STATIC_BASE}${eventCard.audioUrl}`;
      
      const audio = new Audio(audioSrc);
      audioRef.current = audio;
      audio.play().catch(e => console.log("Autoplay blocked", e));
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
  }, [eventCard]);

  // ✅ 核心修复：增加重试逻辑的 fetch
  const fetchWithRetry = async (url: string, options: RequestInit, retries = 3): Promise<Response> => {
    try {
      const res = await fetch(url, options);
      if (!res.ok) throw new Error(res.statusText);
      return res;
    } catch (err) {
      if (retries > 0) {
        console.log(`Retrying... attempts left: ${retries}`);
        // 等待 1 秒后重试
        await new Promise(resolve => setTimeout(resolve, 1000));
        return fetchWithRetry(url, options, retries - 1);
      }
      throw err;
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;
    const uid = localStorage.getItem("uid");
    const content = inputText;
    
    setMessages(prev => [...prev, { id: Date.now().toString(), sender: "USER", content }]);
    setInputText("");
    setIsLoading(true);
    setLastEmotion([]);

    try {
      // 使用重试机制发送请求
      const res = await fetchWithRetry(`${API_BASE}/chat/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, content }),
      });
      
      const data = await res.json();
      
      // AI 回复
      setMessages(prev => [...prev, { id: Date.now().toString()+"_ai", sender: "AI", content: data.reply }]);

      if (data.debug_analysis?.tags) setLastEmotion(data.debug_analysis.tags);

      if (data.worldline) {
        setDrift(data.worldline.current_drift);
        setMaxDrift(data.worldline.max_drift);
        if (data.worldline.event) {
          setEventCard(data.worldline.event);
        }
      }
    } catch (error) {
      if (error instanceof Error) console.error(error.message);
      // 给用户一个友好的提示
      setMessages(prev => [...prev, { id: Date.now().toString()+"_err", sender: "AI", content: "（信号受到干扰，请再说一次...）" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    }
  };

  const renderMessageContent = (content: string) => {
    const parts = content.split(/(\[[A-Z]+\])/g);
    return parts.map((part, i) => {
      const config = EMOTION_CONFIG[part];
      if (config) {
        const Icon = config.icon;
        return (
          <span key={i} className="inline-flex align-middle mx-1 relative">
            <Icon className={`w-5 h-5 ${config.color} ${config.anim} ${config.bg}`} />
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // UI 部分保持不变
  return (
    <div className="flex flex-col h-screen bg-[#0a0e27] text-slate-100 overflow-hidden relative">
      
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-purple-900/20 rounded-full blur-[100px] animate-pulse-slow" />
      </div>

      <Dialog open={!!eventCard} onOpenChange={() => setEventCard(null)}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-amber-500/40 text-slate-100 rounded-2xl w-[90%] max-w-sm shadow-[0_0_50px_rgba(245,158,11,0.2)]">
          <DialogHeader>
            <DialogTitle className="text-xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500 flex items-center gap-2 font-bold tracking-wide">
              <Sparkles className="w-5 h-5 text-yellow-400 fill-yellow-400" /> 
              世界线变动：{eventCard?.title}
            </DialogTitle>
            <div className="my-4 p-4 bg-black/30 rounded-lg border border-amber-500/20">
                <DialogDescription className="text-slate-200 text-base leading-relaxed italic font-serif">
                &quot;{eventCard?.content}&quot;
                </DialogDescription>
            </div>
          </DialogHeader>
          
          <div className="flex flex-col gap-3 mt-2">
             {eventCard?.audioUrl && (
                 <div className="flex justify-center">
                    <button onClick={playAudio} className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs transition-colors border border-amber-500/20">
                        <Volume2 className="w-3 h-3" /> 重听心声
                    </button>
                 </div>
             )}
             <Button onClick={() => setEventCard(null)} className="w-full bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-white font-bold shadow-lg">
                收录此记忆 (SSR)
             </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="bg-slate-900/80 backdrop-blur-md pt-safe-area-top z-30 border-b border-white/5">
         <div className="flex items-center justify-between px-4 py-2 text-[10px] text-slate-400 uppercase tracking-widest font-mono">
            <span className="flex items-center gap-1.5 text-indigo-300">
                <Hexagon className="w-3 h-3 fill-indigo-500/20" /> 
                Drift Resonance
            </span>
            <span className="text-indigo-300">{drift}/{maxDrift}</span>
         </div>
         <div className="h-0.5 w-full bg-slate-800/50">
            <div 
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                style={{ width: `${Math.min((drift / maxDrift) * 100, 100)}%` }}
            />
         </div>
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/50 backdrop-blur-md z-20">
        <div className="flex items-center gap-2">
          <button onClick={() => router.push('/dashboard')} className="p-2 -ml-2 rounded-full hover:bg-white/10 active:scale-95 transition text-slate-400">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="font-bold text-base flex items-center gap-2 text-slate-100 tracking-wide">
              {roleName}
              {lastEmotion.length > 0 && (
                <div className="flex gap-1 animate-in fade-in zoom-in">
                  {lastEmotion.map(tag => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.5 bg-pink-500/10 text-pink-300 border border-pink-500/20 rounded-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </h1>
            <p className="text-[10px] text-emerald-400/80 font-mono tracking-wider flex items-center gap-1.5">
               <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
               </span>
               LINK STABLE
            </p>
          </div>
        </div>
        <button className="p-2 rounded-full hover:bg-white/10 text-slate-500">
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth z-10">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex w-full ${msg.sender === "USER" ? "justify-end" : "justify-start"} animate-in slide-in-from-bottom-2 duration-300`}
          >
            {msg.sender === "AI" && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-[1px] mr-3 shrink-0 shadow-lg self-start mt-1">
                 <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
                    <span className="text-xs text-white font-bold">{roleName[0]}</span>
                 </div>
              </div>
            )}
            
            <div
              className={`max-w-[85%] px-4 py-3 text-[15px] leading-relaxed shadow-sm backdrop-blur-sm
                ${msg.sender === "USER" 
                  ? "bg-gradient-to-br from-indigo-600 to-cyan-600 text-white rounded-2xl rounded-tr-sm shadow-indigo-900/20" 
                  : "bg-slate-800/80 text-slate-200 border border-white/5 rounded-2xl rounded-tl-sm"
                }`}
            >
              {renderMessageContent(msg.content)}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start w-full animate-in fade-in">
             <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/5 mr-3 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
             </div>
             <div className="bg-slate-800/50 px-4 py-3 rounded-2xl rounded-tl-sm border border-white/5 flex items-center h-[46px]">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></div>
                </div>
              </div>
          </div>
        )}

        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="p-4 bg-slate-900/80 backdrop-blur-xl border-t border-white/5 z-20 pb-safe">
        <form 
          className="flex items-center gap-3 max-w-4xl mx-auto relative"
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        >
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your destiny..."
            className="flex-1 bg-slate-950/50 border-slate-700 text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 h-12 rounded-full pl-5 pr-12 transition-all shadow-inner"
          />
          
          <Button 
            type="submit" 
            size="icon"
            className={`absolute right-1 top-1 h-10 w-10 rounded-full shadow-lg transition-all active:scale-95
              ${inputText.trim() 
                ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-cyan-500/20" 
                : "bg-slate-800 text-slate-600"}`}
            disabled={isLoading || !inputText.trim()}
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}