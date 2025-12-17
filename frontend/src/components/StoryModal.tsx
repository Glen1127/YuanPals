"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Choice {
  text: string;
  effect: string;
}

export interface StoryEvent {
  id: string;
  title: string;
  narrative: string;
  choices?: Choice[];
  audioUrl?: string;
  route?: string;
  rarity?: string;
}

interface StoryModalProps {
  event: StoryEvent | null;
  onClose: () => void;
  onChoice: (effect: string) => void;
}

export function StoryModal({ event, onClose, onChoice }: StoryModalProps) {
  // ✅ 状态初始化为 false。
  // 因为父组件传了 key，每次新事件 id 不同，这里都会重新初始化，无需 useEffect 重置。
  const [showChoices, setShowChoices] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (event) {
      // ❌ 已删除：setShowChoices(false); 
      // 这行会导致 Cascading Render 报错，现在依靠 key 重置状态。
      
      // 3秒后显示选项，让用户先读文字
      const timer = setTimeout(() => setShowChoices(true), 3000);

      if (event.audioUrl) {
        // 动态计算音频地址
        const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
        const STATIC_BASE = API_URL.replace('/api', '');
        
        const audioSrc = event.audioUrl.startsWith('http') 
          ? event.audioUrl 
          : `${STATIC_BASE}${event.audioUrl}`;

        const audio = new Audio(audioSrc);
        audioRef.current = audio;
        audio.play().catch(e => console.log("Autoplay blocked", e));
      }

      return () => {
        clearTimeout(timer);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
      };
    }
  }, [event]);

  if (!event) return null;

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-6"
        >
          {/* 背景光效 */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
             <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[150px] animate-pulse-slow" />
             <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-900/20 rounded-full blur-[150px] animate-pulse-slow" />
          </div>

          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="relative w-full max-w-lg bg-[#0d0520] border border-yellow-500/30 rounded-2xl p-8 shadow-2xl overflow-hidden"
          >
            {/* 装饰边框 */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent" />
            
            {/* 标题 */}
            <div className="text-center mb-6">
                <div className="flex items-center justify-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-yellow-400 animate-spin-slow" />
                    <h2 className="text-2xl font-serif text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-500 tracking-wider">
                        {event.title}
                    </h2>
                    <Sparkles className="w-5 h-5 text-yellow-400 animate-spin-slow" />
                </div>
                <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent" />
            </div>

            {/* 旁白 */}
            <div className="mb-8 min-h-[100px] flex items-center justify-center">
                <p className="text-lg text-slate-200 font-serif leading-relaxed text-center italic opacity-90">
                    &quot;{event.narrative}&quot;
                </p>
            </div>

            {/* 选项区域 */}
            <div className="space-y-4">
                {showChoices ? (
                    (event.choices || []).map((choice, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.2 }}
                        >
                            <Button 
                                onClick={() => {
                                    onChoice(choice.effect);
                                    onClose();
                                }}
                                className="w-full h-14 text-base font-normal bg-white/5 hover:bg-white/10 border border-white/10 hover:border-yellow-500/50 text-slate-200 hover:text-yellow-200 transition-all duration-300 justify-start px-6 relative group overflow-hidden"
                            >
                                <span className="absolute left-0 top-0 h-full w-1 bg-yellow-500/0 group-hover:bg-yellow-500/100 transition-all duration-300" />
                                <span className="mr-3 text-yellow-500/50 group-hover:text-yellow-500">◇</span>
                                {choice.text}
                            </Button>
                        </motion.div>
                    ))
                ) : (
                    <div className="h-32 flex items-center justify-center">
                        <div className="flex gap-1">
                            <div className="w-2 h-2 bg-yellow-500/50 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                            <div className="w-2 h-2 bg-yellow-500/50 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                            <div className="w-2 h-2 bg-yellow-500/50 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                        </div>
                    </div>
                )}
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}