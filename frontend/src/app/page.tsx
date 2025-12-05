"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Sparkles, ArrowRight, Star, Hexagon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen w-full bg-[#05050a] text-white overflow-hidden flex flex-col items-center justify-center">
      
      {/* 🌌 1. 背景动效层 (复用全局样式) */}
      <div className="absolute inset-0 pointer-events-none">
        {/* 顶部极光 */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse-slow" />
        {/* 底部暖光 */}
        <div className="absolute bottom-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-900/10 rounded-full blur-[100px] animate-pulse-slow" />
        
        {/* 星尘粒子 (静态装饰) */}
        <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-white/40 rounded-full shadow-[0_0_10px_white]" />
        <div className="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-purple-400/40 rounded-full shadow-[0_0_15px_purple]" />
        <div className="absolute bottom-1/4 right-1/4 w-1 h-1 bg-amber-400/40 rounded-full" />
      </div>

      {/* 🌀 2. 核心视觉：旋转星盘 (SVG) */}
      <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
         <motion.div 
            animate={{ rotate: 360 }} 
            transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
            className="w-[800px] h-[800px]"
         >
            <svg viewBox="0 0 800 800" className="w-full h-full">
               <circle cx="400" cy="400" r="350" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-slate-700" strokeDasharray="10 5"/>
               <circle cx="400" cy="400" r="280" fill="none" stroke="currentColor" strokeWidth="0.3" className="text-indigo-500"/>
               <path d="M400 50 L400 750 M50 400 L750 400" stroke="currentColor" strokeWidth="0.5" className="text-slate-800" />
            </svg>
         </motion.div>
      </div>

      {/* 🚀 3. 主内容区 */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl px-6">
        
        {/* Logo 徽章 */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1, type: "spring" }}
          className="mb-8 relative"
        >
           <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full" />
           <Hexagon className="w-20 h-20 text-indigo-400 fill-indigo-500/10 relative z-10 animate-float" />
           <Sparkles className="w-8 h-8 text-amber-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 animate-pulse" />
        </motion.div>

        {/* 标题 */}
        <motion.h1 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-5xl md:text-7xl font-bold tracking-tighter mb-4"
        >
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-purple-300 text-glow">
            YuanPals
          </span>
        </motion.h1>

        {/* Slogan */}
        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-lg md:text-xl text-slate-400 mb-10 font-light tracking-wide max-w-lg"
        >
          命理 · 羁绊 · 世界线
          <br />
          <span className="text-sm opacity-60 mt-2 block">
            AI Driven Destiny Companion System
          </span>
        </motion.p>

        {/* 核心按钮 */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.8 }}
        >
          <Link href="/login">
            <Button className="h-14 px-10 rounded-full text-lg font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-[0_0_30px_-5px_rgba(99,102,241,0.6)] hover:shadow-[0_0_50px_-5px_rgba(99,102,241,0.8)] transition-all duration-300 hover:scale-105 border border-white/10 group">
              <Star className="w-5 h-5 mr-2 fill-white/20 group-hover:rotate-45 transition-transform duration-500" />
              开启命运终端
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>

        {/* 底部协议 */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
          className="absolute bottom-8 text-[10px] text-slate-600 uppercase tracking-widest"
        >
           System Version 1.0 • Secure Connection
        </motion.div>

      </div>
    </div>
  );
}