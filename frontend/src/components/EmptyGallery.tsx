"use client";

import { motion } from "motion/react";

export function EmptyGallery() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      {/* 旋转罗盘动画 */}
      <div className="relative w-48 h-48 mb-8 opacity-80">
        <motion.div
          className="absolute inset-0 border-2 border-dashed border-purple-500/30 rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-4 border border-cyan-500/30 rounded-full"
          animate={{ rotate: -360 }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
           <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_15px_white] animate-pulse" />
        </div>
      </div>

      {/* 文字 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-cyan-300 mb-2">
          星图未启
        </h3>
        <p className="text-sm text-slate-500 max-w-xs mx-auto">
          命运的轨迹尚未显现。去和TA对话，触发你们的第一个羁绊节点吧。
        </p>
      </motion.div>
    </div>
  );
}