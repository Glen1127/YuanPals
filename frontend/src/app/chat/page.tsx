"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl'; 
import { 
  Send, ChevronLeft, Loader2, MoreVertical, Hexagon,
  Sun, Flame, Zap, CloudRain, Heart, Coffee, HelpCircle, Snowflake, Ghost, LucideIcon, Activity,
  GitBranch, CheckCircle2 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// --- 环境变量 ---
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const API_BASE = API_URL; 
const SSE_URL = `${API_URL}/chat/events`;

// --- Emotion Config ---
const EMOTION_CONFIG: Record<string, { icon: LucideIcon, color: string, bg: string, anim: string }> = {
  "[HAPPY]": { icon: Sun, color: "text-yellow-400", bg: "shadow-[0_0_15px_rgba(250,204,21,0.6)]", anim: "animate-[spin_6s_linear_infinite]" },
  "[ANGRY]": { icon: Flame, color: "text-red-500", bg: "drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]", anim: "animate-pulse" },
  "[SHOCK]": { icon: Zap, color: "text-purple-400", bg: "drop-shadow-[0_0_10px_rgba(192,132,252,0.9)]", anim: "animate-bounce" },
  "[SAD]": { icon: CloudRain, color: "text-blue-400", bg: "drop-shadow-[0_0_5px_rgba(96,165,250,0.5)]", anim: "animate-pulse" },
  "[THINK]": { icon: Hexagon, color: "text-emerald-400", bg: "shadow-[0_0_8px_rgba(52,211,153,0.4)]", anim: "animate-[spin_3s_linear_infinite]" },
  "[FIGHT]": { icon: Activity, color: "text-orange-500", bg: "drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]", anim: "animate-ping" },
  "[LOVE]": { icon: Heart, color: "text-pink-500", bg: "drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]", anim: "animate-pulse" },
  "[TIRED]": { icon: Coffee, color: "text-stone-400", bg: "opacity-80", anim: "animate-pulse" },
  "[CONFUSED]": { icon: HelpCircle, color: "text-amber-300", bg: "rotate-12", anim: "animate-bounce" },
  "[SERIOUS]": { icon: Snowflake, color: "text-cyan-200", bg: "drop-shadow-[0_0_10px_rgba(165,243,252,0.6)]", anim: "animate-[spin_10s_linear_infinite]" },
  "[PLAYFUL]": { icon: Ghost, color: "text-fuchsia-400", bg: "drop-shadow-[0_0_8px_rgba(232,121,249,0.6)]", anim: "animate-bounce" },
  "[ENERGETIC]": { icon: Activity, color: "text-orange-400", bg: "shadow-[0_0_10px_rgba(251,146,60,0.6)]", anim: "animate-pulse" },
  "[EXCITED]": { icon: Zap, color: "text-yellow-300", bg: "shadow-[0_0_12px_rgba(253,224,71,0.6)]", anim: "animate-bounce" },
};
const DEFAULT_EMOTION = { icon: Activity, color: "text-indigo-400", bg: "opacity-70", anim: "animate-pulse" };

// --- 数据结构 ---
interface EventData {
  id: string;
  title: string;
  narrative: string;
  choices: { text: string; effect: string }[];
  rarity: string;
  selectedChoice?: string;
}

interface Message {
  id: string;
  sender: "USER" | "AI" | "SYSTEM";
  type: "text" | "story";
  content?: string;
  event?: EventData;
  createdAt?: string;
}

// 临时接口：处理后端可能的旧数据格式
interface LegacyMessage {
  id: string;
  sender?: string;
  type?: string;
  content?: string;
  event?: EventData;
}

export default function ChatRoom() {
  const t = useTranslations('Chat');
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [roleName, setRoleName] = useState("TA");
  const [drift, setDrift] = useState(0);
  const [maxDrift, setMaxDrift] = useState(30); 
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [storyPending, setStoryPending] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [worldlineEnabled, setWorldlineEnabled] = useState(true);
  const [pureChat, setPureChat] = useState(false);

  useEffect(() => {
    const storedUid = localStorage.getItem("uid");
    if (storedUid) setUid(storedUid);
    else router.push("/login");
  }, [router]);

  // --- 核心数据流 ---
  useEffect(() => {
    if (!uid) return;

    // 获取特性开关
    fetch(`${API_BASE}/admin/feature-flags`, { cache: "no-store" })
      .then(res => res.json())
      .then(data => {
        const flags = data.flags || [];
        const wl = flags.find((f: any) => f.key === "WORLDLINE_ENABLED")?.value ?? false;
        const pure = flags.find((f: any) => f.key === "PURE_CHAT")?.value ?? false;
        setWorldlineEnabled(wl);
        setPureChat(pure);
      })
      .catch(() => {});

    // 获取用户状态
    fetch(`${API_BASE}/user/status?uid=${uid}`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => { if (data.roleName) setRoleName(data.roleName); });

    // ✅ 核心修复：强制禁用缓存，加时间戳防止 304 Not Modified
    fetch(`${API_BASE}/chat/history?uid=${uid}&_t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Pragma': 'no-cache', 'Cache-Control': 'no-cache' }
    })
      .then(res => res.json())
      .then(data => { 
        if (data.messages && Array.isArray(data.messages)) {
            // 数据清洗逻辑
            const cleanMessages: Message[] = data.messages.map((m: LegacyMessage) => {
                let senderType: "USER" | "AI" | "SYSTEM" = "AI";
                if (m.sender?.toUpperCase() === "USER") senderType = "USER";
                if (m.sender?.toUpperCase() === "SYSTEM") senderType = "SYSTEM";

                return {
                    id: m.id,
                    sender: senderType,
                    type: (m.type as "text" | "story") || "text", 
                    content: m.content || "",
                    event: m.event
                };
            });
            setMessages(cleanMessages); 
            // 若历史中有未选择的故事事件，则阻塞聊天
            const hasPendingStory = cleanMessages.some(
              (m) => m.type === "story" && m.event && !m.event.selectedChoice
            );
            if (hasPendingStory) setStoryPending(true);
        }
      })
      .catch(err => console.error("History fetch failed", err));

    const eventSource = new EventSource(`${SSE_URL}?uid=${uid}`);
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'new_message') {
          setMessages(prev => {
             if (prev.some(m => m.id === data.message.id)) return prev;
             return [...prev, { ...data.message, type: 'text', sender: data.message.sender.toUpperCase() }];
          });
        }
        
        if (data.type === 'story_event' && worldlineEnabled) {
            const rawEvent = data.data;
            const storyMsg: Message = {
                id: rawEvent.id,
                sender: "SYSTEM",
                type: "story",
                event: {
                    id: rawEvent.id,
                    title: rawEvent.title,
                    narrative: rawEvent.narrative || rawEvent.content || "",
                    choices: rawEvent.choices || [],
                    rarity: rawEvent.rarity || "R"
                }
            };
            setMessages(prev => [...prev, storyMsg]);
            setStoryPending(true);
            setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
        }

        if (data.type === 'drift_update' && worldlineEnabled) {
            setDrift(data.data.current);
            setMaxDrift(data.data.max);
        }

      } catch (e) { console.error("SSE Parse Error", e); }
    };
    return () => eventSource.close();
  }, [uid]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (storyPending && worldlineEnabled) {
      toast.error("请先完成当前世界线事件选择");
      return;
    }
    if (!inputText.trim() || isLoading || !uid) return;
    const content = inputText;
    
    // 乐观 UI 更新
    setMessages(prev => [...prev, { id: Date.now().toString(), sender: "USER", type: "text", content }]);
    setInputText("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // 如果后端返回了回复，直接显示 (双保险)
      if (data.reply) {
          setMessages(prev => [
              ...prev, 
              { 
                  id: Date.now().toString() + "_ai", 
                  sender: "AI", 
                  type: "text",
                  content: data.reply 
              }
          ]);
      }
    } catch (error) {
      toast.error(t('error') || "Connection Error"); 
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessageContent = (content: string) => {
    if (!content) return null;
    const parts = content.split(/(\[[A-Z_]+\])/g);
    return parts.map((part, i) => {
      let config = EMOTION_CONFIG[part];
      if (!config && part.startsWith('[') && part.endsWith(']')) config = DEFAULT_EMOTION;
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

  const handleStoryChoice = async (msgId: string, effect: string, text: string) => {
      setMessages(prev => prev.map(m => {
          if (m.id === msgId && m.event) {
              return { ...m, event: { ...m.event, selectedChoice: text } };
          }
          return m;
      }));

      try {
          await fetch(`${API_BASE}/chat/choice`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ uid, text, effect })
          });
          setStoryPending(false);
      } catch (e) { console.error("Choice error", e); }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0e27] text-slate-100 overflow-hidden relative font-sans">
      
      {/* 背景动画 */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-purple-900/20 rounded-full blur-[100px] animate-pulse-slow" />
      </div>

      {/* Drift Bar */}
      {worldlineEnabled && (
        <div className="bg-slate-900/80 backdrop-blur-md pt-safe-area-top z-30 border-b border-white/5">
           <div className="flex items-center justify-between px-4 py-2 text-[10px] text-slate-400 uppercase tracking-widest font-mono">
              <span className="flex items-center gap-1.5 text-indigo-300">
                  <Hexagon className="w-3 h-3 fill-indigo-500/20" /> 
                  {t('drift')} 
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
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-slate-900/50 backdrop-blur-md z-20">
        <div className="flex items-center gap-3">
            <button onClick={() => router.push('/dashboard')} className="p-2 -ml-2 rounded-full hover:bg-white/10 active:scale-95 transition text-slate-400">
                <ChevronLeft className="w-6 h-6" />
            </button>
            <div>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]" />
                    <h1 className="font-bold text-base flex items-center gap-2 text-slate-100 tracking-wide font-serif">
                        {t('online')}
                    </h1>
                </div>
                <p className="text-[10px] text-muted-foreground tracking-[0.2em] uppercase">
                    {t('linkStable')}
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-xs text-indigo-300/60 font-mono">{roleName}</span>
            <MoreVertical className="w-5 h-5 text-slate-500" />
        </div>
      </header>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth z-10">
        {messages.map((msg) => {
            
            // --- 情况 A: 剧情卡片 ---
            if (msg.type === 'story' && msg.event && worldlineEnabled) {
                return (
                    <div key={msg.id} className="w-full flex justify-center py-4 animate-in zoom-in-95 duration-500">
                        <div className="w-[90%] max-w-sm bg-slate-900/90 border border-yellow-500/30 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(234,179,8,0.1)]">
                            <div className="h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent opacity-50" />
                            <div className="p-5 text-center">
                                <div className="flex items-center justify-center gap-2 mb-3 text-yellow-500">
                                    <GitBranch className="w-4 h-4" />
                                    <span className="text-xs font-bold tracking-widest uppercase">World Line Divergence</span>
                                </div>
                                <h3 className="text-lg font-serif font-bold text-slate-100 mb-2">{msg.event.title}</h3>
                                <p className="text-sm text-slate-400 italic leading-relaxed mb-6">
                                    &quot;{msg.event.narrative}&quot;
                                </p>
                                
                                <div className="space-y-2">
                                    {msg.event.choices.map((choice, idx) => {
                                        const isSelected = msg.event?.selectedChoice === choice.text;
                                        const isDisabled = !!msg.event?.selectedChoice;

                                        return (
                                            <button
                                                key={idx}
                                                onClick={() => handleStoryChoice(msg.id, choice.effect, choice.text)}
                                                disabled={isDisabled}
                                                className={`
                                                    w-full p-3 rounded-lg text-sm border transition-all duration-300 flex items-center justify-center gap-2
                                                    ${isSelected 
                                                        ? "bg-yellow-500/20 border-yellow-500 text-yellow-200" 
                                                        : isDisabled
                                                            ? "opacity-30 border-transparent bg-slate-800"
                                                            : "bg-slate-800/50 border-slate-700 hover:border-yellow-500/50 hover:bg-slate-800"
                                                    }
                                                `}
                                            >
                                                {isSelected && <CheckCircle2 className="w-3 h-3" />}
                                                {choice.text}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            }

            // --- 情况 B: 普通文本 ---
            return (
                <div key={msg.id} className={`flex w-full ${msg.sender === "USER" ? "justify-end" : "justify-start"} animate-in slide-in-from-bottom-2 duration-300`}>
                    {msg.sender === "AI" && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-[1px] mr-3 shrink-0 shadow-lg self-start mt-1">
                        <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
                            <span className="text-xs text-white font-bold">{roleName[0]}</span>
                        </div>
                    </div>
                    )}
                    
                    <div className={`flex flex-col max-w-[85%] ${msg.sender === "USER" ? "items-end" : "items-start"}`}>
                        <div className={`px-4 py-3 text-[15px] leading-relaxed shadow-sm backdrop-blur-sm ${msg.sender === "USER" ? "bg-gradient-to-br from-indigo-600 to-cyan-600 text-white rounded-2xl rounded-tr-sm shadow-indigo-900/20" : "bg-slate-800/80 text-slate-200 border border-white/5 rounded-2xl rounded-tl-sm"}`}>
                        {renderMessageContent(msg.content || "")}
                        </div>
                    </div>
                </div>
            );
        })}
        {isLoading && (
          <div className="flex justify-start w-full animate-in fade-in">
             <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/5 mr-3 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin text-slate-500" /></div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="p-4 bg-slate-900/80 backdrop-blur-xl border-t border-white/5 z-20 pb-safe">
        <form className="flex items-center gap-3 max-w-4xl mx-auto relative" onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
          <Input 
            value={inputText} 
            onChange={(e) => setInputText(e.target.value)} 
            placeholder={t('placeholder')} 
            className="flex-1 bg-slate-950/50 border-slate-700 text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 h-12 rounded-full pl-5 pr-12 transition-all shadow-inner" 
            disabled={storyPending}
          />
          <Button type="submit" size="icon" className="absolute right-1 top-1 h-10 w-10 rounded-full shadow-lg bg-indigo-600 hover:bg-indigo-500" disabled={isLoading || !inputText.trim() || storyPending}><Send className="w-4 h-4" /></Button>
        </form>
      </div>
    </div>
  );
}
