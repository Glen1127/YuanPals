"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const FLAGS_ENDPOINT = `${API_URL.replace(/\/$/, "")}/admin/feature-flags`;

type Flag = { key: string; value: any };

const FLAG_META: Record<
  string,
  { title: string; desc: string; highlight?: "green" | "red" | "blue" }
> = {
  PURE_CHAT: {
    title: "纯净角色聊天",
    desc: "仅角色对话，不调用 MemOS / 命理 / 世界线 / 调度。",
    highlight: "green",
  },
  LITE_MEMORY_ENABLED: {
    title: "Lite 记忆",
    desc: "本地情绪/事实轻量记忆，提升陪伴感，纯净模式推荐开启。",
    highlight: "green",
  },
  MEMOS_ENABLED: {
    title: "MemOS 开关",
    desc: "关闭后聊天/调度跳过 MemOS，使用本地兜底记忆。",
  },
  MEMOS_ADD_ENABLED: {
    title: "MemOS 写入",
    desc: "开启 MemOS 时是否写入 /product/add。",
  },
  MEMOS_SEARCH_ENABLED: {
    title: "MemOS 检索",
    desc: "开启 MemOS 时是否检索 /product/search。",
  },
  MEMOS_DUAL_WRITE_LITE: {
    title: "MemOS 双写 Lite",
    desc: "写 MemOS 时同时写入 Lite 记忆，便于降级回退。",
    highlight: "green",
  },
  MEMOS_FALLBACK_TO_LITE: {
    title: "MemOS 故障回退",
    desc: "MemOS 超时/错误时自动回退 Lite 摘要。",
    highlight: "green",
  },
  MEMOS_TIMEOUT_MS: {
    title: "MemOS 超时（ms）",
    desc: "MemOS 调用超时预算（毫秒）。",
  },
  WORLDLINE_ENABLED: {
    title: "世界线开关",
    desc: "关闭后不推进世界线、不触发故事事件。",
  },
  FATE_ENABLED: {
    title: "命理开关",
    desc: "关闭后跳过命理相关的提示/计算。",
  },
  SCHEDULER_ENABLED: {
    title: "调度开关",
    desc: "关闭后不触发定时推送（每日问候、精准关怀等）。",
  },
};

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(false);

  const loadFlags = async () => {
    try {
      setLoading(true);
      const res = await fetch(FLAGS_ENDPOINT);
      const data = await res.json();
      if (data.flags) setFlags(data.flags);
    } catch (err) {
      console.error(err);
      toast.error("获取开关状态失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFlags();
  }, []);

  const toggleFlag = async (flag: Flag) => {
    try {
      setLoading(true);
      const res = await fetch(FLAGS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: flag.key,
          value: typeof flag.value === "boolean" ? !flag.value : flag.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "更新失败");
      toast.success("已更新");
      setFlags((prev) =>
        prev.map((f) => (f.key === flag.key ? { ...f, value: data.value } : f))
      );
    } catch (err) {
      console.error(err);
      toast.error("更新开关失败");
    } finally {
      setLoading(false);
    }
  };

  const sortedFlags = [...flags].sort((a, b) => a.key.localeCompare(b.key));

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold">后台开关</h1>
          <p className="text-sm text-muted-foreground">无需重启即可控制服务开关。</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedFlags.map((flag) => {
            const meta = FLAG_META[flag.key] || { title: flag.key, desc: "" };
            const isTimeout = flag.key === "MEMOS_TIMEOUT_MS";
            return (
              <Card key={flag.key}>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>{meta.title}</CardTitle>
                    {meta.highlight === "green" && <Badge variant="outline">推荐开启</Badge>}
                    {meta.highlight === "red" && <Badge variant="destructive">谨慎</Badge>}
                  </div>
                  <CardDescription>{meta.desc}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">实时状态</div>
                    <div className="text-lg font-semibold">
                      {isTimeout ? `${flag.value} ms` : flag.value ? "已开启" : "已关闭"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {isTimeout ? (
                      <Input
                        type="number"
                        className="w-24"
                        defaultValue={Number(flag.value) || 1500}
                        onBlur={async (e) => {
                          const val = parseInt(e.target.value || "0", 10);
                          await toggleFlag({ ...flag, value: val } as any);
                        }}
                        disabled={loading}
                      />
                    ) : (
                      <Switch
                        checked={!!flag.value}
                        onCheckedChange={() => toggleFlag(flag)}
                        disabled={loading}
                      />
                    )}
                    <Button variant="outline" onClick={loadFlags} disabled={loading}>
                      刷新
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
