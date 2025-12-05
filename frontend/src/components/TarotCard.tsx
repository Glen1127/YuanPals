"use client";

import { motion } from "motion/react";
import { Flame, Droplet, Leaf, Gem, Mountain, Sparkles } from "lucide-react";

// 定义传入的卡片数据结构 (适配后端 API)
export interface TarotCardProps {
  data: {
    id: string;
    type: string;
    title: string;
    content: string;
    rarity: string; // "R" | "SR" | "SSR"
    element: string; // "木" | "火" | "土" | "金" | "水"
    createdAt: string;
  };
  index: number;
}

// 元素映射 (汉字转英文 key)
const elementMap: Record<string, "Fire" | "Water" | "Wood" | "Metal" | "Earth"> = {
  "火": "Fire", "水": "Water", "木": "Wood", "金": "Metal", "土": "Earth",
  // 容错处理
  "Fire": "Fire", "Water": "Water", "Wood": "Wood", "Metal": "Metal", "Earth": "Earth"
};

const elementIcons = {
  Fire: Flame, Water: Droplet, Wood: Leaf, Metal: Gem, Earth: Mountain,
};

// 视觉配置
const rarityStyles = {
  SSR: {
    borderGradient: "from-yellow-400 via-amber-200 to-yellow-500",
    bgGradient: "from-amber-950/80 via-black/80 to-amber-900/80",
    glowColor: "shadow-amber-500/30",
    textColor: "text-amber-200",
    badgeBg: "bg-gradient-to-r from-amber-600 to-yellow-600",
    particles: true,
    holographic: true,
  },
  SR: {
    borderGradient: "from-purple-500 via-pink-500 to-purple-600",
    bgGradient: "from-purple-950/80 via-black/80 to-purple-900/80",
    glowColor: "shadow-purple-500/30",
    textColor: "text-purple-200",
    badgeBg: "bg-gradient-to-r from-purple-600 to-pink-600",
    particles: false,
    holographic: false,
  },
  R: {
    borderGradient: "from-cyan-600 via-blue-600 to-cyan-700",
    bgGradient: "from-slate-950/90 via-slate-900/90 to-slate-950/90",
    glowColor: "shadow-cyan-500/20",
    textColor: "text-cyan-200",
    badgeBg: "bg-slate-800 border border-cyan-500/30",
    particles: false,
    holographic: false,
  },
};

export function TarotCard({ data, index }: TarotCardProps) {
  const rarityKey = (["SSR", "SR", "R"].includes(data.rarity) ? data.rarity : "R") as keyof typeof rarityStyles;
  const config = rarityStyles[rarityKey];
  
  const elementKey = elementMap[data.element] || "Earth";
  const ElementIcon = elementIcons[elementKey];

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.6, type: "spring" }}
      className="group relative w-full"
    >
      {/* 卡片发光容器 */}
      <div className={`relative rounded-xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl ${config.glowColor} shadow-lg`}>
        
        {/* 1. 流光边框 */}
        <div className="absolute -inset-[1.5px] rounded-xl bg-gradient-to-b from-white/20 to-transparent opacity-20 group-hover:opacity-100 transition-opacity duration-500" />
        <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${config.borderGradient} opacity-30 group-hover:opacity-100 transition-opacity duration-500`} />

        {/* 2. 卡片主体 */}
        <div className={`relative h-full overflow-hidden rounded-xl bg-gradient-to-br ${config.bgGradient} p-[1px]`}>
          
          {/* 内部纹理背景 */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
             {/* 模拟 SVG 纹理 */}
             <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <pattern id={`grid-${index}`} width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" className={config.textColor} opacity="0.2"/>
                </pattern>
                <rect width="100" height="100" fill={`url(#grid-${index})`} />
             </svg>
             {/* 巨大的五行背景字 */}
             <div className={`absolute -right-4 -bottom-4 text-9xl font-serif opacity-10 ${config.textColor}`}>
                {data.element}
             </div>
          </div>

          {/* SSR 全息效果 */}
          {config.holographic && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100"
              animate={{ backgroundPosition: ["0% 0%", "200% 200%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              style={{ backgroundSize: "200% 200%" }}
            />
          )}

          {/* 3. 内容层 */}
          <div className="relative z-10 flex flex-col h-full min-h-[260px] p-5 backdrop-blur-sm">
            
            {/* 顶部：稀有度 & 元素 */}
            <div className="flex justify-between items-start mb-4">
               <div className={`px-2 py-0.5 text-[10px] font-bold rounded-sm shadow-sm ${config.badgeBg} text-white tracking-widest`}>
                  {data.rarity}
               </div>
               <div className={`p-1.5 rounded-full border border-white/10 bg-white/5 ${config.textColor}`}>
                  <ElementIcon className="w-4 h-4" />
               </div>
            </div>

            {/* 中部：标题 */}
            <div className="text-center my-2 space-y-1">
               <h3 className={`text-xl font-bold tracking-wide ${config.textColor} drop-shadow-md font-serif`}>
                 {data.title}
               </h3>
               <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em]">
                 {data.type}
               </p>
            </div>

            {/* 装饰分割线 */}
            <div className="flex items-center gap-2 opacity-50 my-3">
               <div className={`h-px flex-1 bg-gradient-to-r from-transparent to-${config.textColor.split('-')[1]}-500`}/>
               <div className="w-1 h-1 rounded-full bg-white"/>
               <div className={`h-px flex-1 bg-gradient-to-l from-transparent to-${config.textColor.split('-')[1]}-500`}/>
            </div>

            {/* 底部：文案 */}
            <div className="flex-1 bg-black/20 rounded p-3 border border-white/5">
               <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-4 opacity-90">
                 {data.content}
               </p>
            </div>

            {/* 底部日期 */}
            <div className="mt-3 text-right">
               <span className="text-[10px] text-slate-500 font-mono">
                 {new Date(data.createdAt).toLocaleDateString()}
               </span>
            </div>

          </div>
        </div>
      </div>
    </motion.div>
  );
}