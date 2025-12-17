"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000/api";
const ADMIN_TOKEN = process.env.NEXT_PUBLIC_ADMIN_TOKEN || "";
const HEADERS = ADMIN_TOKEN ? { "X-Admin-Token": ADMIN_TOKEN, "Content-Type": "application/json" } : { "Content-Type": "application/json" };

type CapabilityDef = { key: string; name: string; description: string; tier?: string };
type OverrideItem = { capabilityKey: string; enabled: boolean };

type ScopeType = "GLOBAL" | "PLAN" | "USER" | "ROLE";
type State = "on" | "off";

export default function CapabilityAdminPage() {
  const [defs, setDefs] = useState<CapabilityDef[]>([]);
  const [overrides, setOverrides] = useState<Record<string, State>>({});
  const [scopeType, setScopeType] = useState<ScopeType>("GLOBAL");
  const [scopeId, setScopeId] = useState<string>("GLOBAL");
  const [resolved, setResolved] = useState<string[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [userQuery, setUserQuery] = useState("");
  const [roleQuery, setRoleQuery] = useState("");
  const [planForm, setPlanForm] = useState({ code: "", name: "" });
  const [loading, setLoading] = useState(false);

  const stateStats = useMemo(() => {
    const counts = { on: 0, off: 0 };
    Object.values(overrides).forEach((v) => {
      if (v === "on") counts.on += 1;
      else counts.off += 1;
    });
    return counts;
  }, [overrides]);

  const hasOverrides = useMemo(() => Object.keys(overrides).length > 0, [overrides]);

  const sortedDefs = useMemo(() => {
    return [...defs].sort((a, b) => a.key.localeCompare(b.key));
  }, [defs]);

  const loadDefs = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/capabilities/defs`, { headers: HEADERS });
      const data = await res.json();
      setDefs(data.capabilities || []);
    } catch (e) {
      toast.error("加载能力定义失败");
    }
  };

  const loadPlans = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/capabilities/plans`, { headers: HEADERS });
      const data = await res.json();
      setPlans(data.plans || []);
    } catch {
      // ignore
    }
  };

  const createPlan = async () => {
    if (!planForm.code) return;
    try {
      const res = await fetch(`${API_URL}/admin/capabilities/plans`, {
        method: "POST",
        headers: HEADERS,
        body: JSON.stringify(planForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "创建失败");
      toast.success("已创建套餐");
      setPlanForm({ code: "", name: "" });
      loadPlans();
    } catch (e: any) {
      toast.error(e.message || "创建失败");
    }
  };

  const loadUsers = async () => {
    try {
      const qs = userQuery ? `?query=${encodeURIComponent(userQuery)}&take=100` : `?take=100`;
      const res = await fetch(`${API_URL}/admin/capabilities/users${qs}`, { headers: HEADERS });
      const data = await res.json();
      setUsers(data.users || []);
    } catch {
      toast.error("加载用户失败");
    }
  };

  const loadRoles = async () => {
    try {
      const qs = roleQuery ? `?query=${encodeURIComponent(roleQuery)}&take=100` : `?take=100`;
      const res = await fetch(`${API_URL}/admin/capabilities/roles${qs}`, { headers: HEADERS });
      const data = await res.json();
      setRoles(data.roles || []);
    } catch {
      toast.error("加载角色失败");
    }
  };

  const loadOverrides = async (sType: ScopeType, sId: string) => {
    if (!sType || !sId) return;
    try {
      const res = await fetch(
        `${API_URL}/admin/capabilities/overrides?scopeType=${encodeURIComponent(sType)}&scopeId=${encodeURIComponent(sId)}`,
        { headers: HEADERS }
      );
      const data = await res.json();
      const map: Record<string, State> = {};
      (data.overrides || []).forEach((o: OverrideItem) => {
        map[o.capabilityKey] = o.enabled ? "on" : "off";
      });
      setOverrides(map);
    } catch (e) {
      toast.error("加载覆盖失败");
    }
  };

  const loadResolved = async (uId?: string, rId?: string) => {
    if (scopeType === "GLOBAL" || scopeType === "PLAN") {
      setResolved([]);
      return;
    }
    try {
      const res = await fetch(
        `${API_URL}/admin/capabilities/resolve?userId=${encodeURIComponent(uId || "")}&roleId=${encodeURIComponent(rId || "")}`,
        { headers: HEADERS }
      );
      const data = await res.json();
      setResolved(data.capabilities || []);
    } catch {
      setResolved([]);
    }
  };

  useEffect(() => {
    loadDefs();
    loadPlans();
    loadUsers();
    loadRoles();
  }, []);

  useEffect(() => {
    loadOverrides(scopeType, scopeId);
    if (scopeType === "USER") {
      loadResolved(scopeId, "");
    } else if (scopeType === "ROLE") {
      loadResolved("", scopeId);
    } else {
      setResolved([]);
    }
  }, [scopeType, scopeId]);

  const toggleState = (key: string) => {
    setOverrides((prev) => {
      const current = prev[key] || "off";
      const next: State = current === "on" ? "off" : "on";
      return { ...prev, [key]: next };
    });
  };

  const save = async () => {
    try {
      setLoading(true);
      const items = Object.entries(overrides)
        .map(([k, v]) => ({ capabilityKey: k, enabled: v === "on" }));
      const res = await fetch(`${API_URL}/admin/capabilities/overrides/batch_upsert`, {
        method: "POST",
        headers: HEADERS,
        body: JSON.stringify({ scopeType, scopeId, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      toast.success("已保存");
      loadOverrides(scopeType, scopeId);
      if (scopeType === "USER") loadResolved(scopeId, "");
      if (scopeType === "ROLE") loadResolved("", scopeId);
    } catch (e: any) {
      toast.error(e.message || "保存失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold">能力矩阵配置</h1>
          <p className="text-sm text-muted-foreground">按 Global / Plan / User / Role 配置能力覆盖。</p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button onClick={save} disabled={loading || !hasOverrides}>保存覆盖</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>作用域</CardTitle>
            <CardDescription>选择作用域后编辑能力覆盖（修改即时生效，无需重启）</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Scope Type</label>
                <select
                  value={scopeType}
                  onChange={(e) => setScopeType(e.target.value as ScopeType)}
                  className="w-full bg-background border rounded px-3 py-2"
                >
                  <option value="GLOBAL">GLOBAL</option>
                  <option value="PLAN">PLAN</option>
                  <option value="USER">USER</option>
                  <option value="ROLE">ROLE</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Scope Id</label>
                {scopeType === "PLAN" && plans.length > 0 ? (
                  <select
                    value={scopeId}
                    onChange={(e) => setScopeId(e.target.value)}
                    className="w-full bg-background border rounded px-3 py-2"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name || p.code}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input value={scopeId} onChange={(e) => setScopeId(e.target.value)} placeholder="GLOBAL/planId/userId/roleId" />
                )}
              </div>
              <div className="flex items-center gap-3">
                <Button onClick={() => { loadOverrides(scopeType, scopeId); if (scopeType === "USER") loadResolved(scopeId, ""); if (scopeType === "ROLE") loadResolved("", scopeId); }}>刷新</Button>
                <Button variant="outline" onClick={() => { setOverrides({}); setResolved([]); }}>清空本地修改</Button>
              </div>
            </div>
            <div className="space-y-3">
              {scopeType === "USER" && (
                <>
                  <label className="text-xs text-muted-foreground">用户列表</label>
                  <div className="flex gap-2">
                    <Input value={userQuery} onChange={(e) => setUserQuery(e.target.value)} placeholder="按 ID/昵称搜索用户" />
                    <Button variant="outline" onClick={loadUsers}>搜索</Button>
                  </div>
                  <div className="max-h-64 overflow-y-auto border rounded p-2 space-y-2">
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="p-2 rounded hover:bg-accent cursor-pointer text-sm"
                        onClick={() => {
                          setScopeId(u.id);
                          loadOverrides("USER", u.id);
                          loadResolved(u.id, "");
                        }}
                      >
                        <div className="font-semibold">{u.nickname || "未命名"}</div>
                        <div className="text-xs text-muted-foreground break-all">{u.id}</div>
                        {u.role && <div className="text-xs text-indigo-400">角色: {u.role.name}</div>}
                        {u.userPlan?.plan && <div className="text-xs text-emerald-400">Plan: {u.userPlan.plan.name || u.userPlan.plan.code}</div>}
                      </div>
                    ))}
                    {users.length === 0 && <div className="text-xs text-muted-foreground">暂无用户</div>}
                  </div>
                </>
              )}
              {scopeType === "ROLE" && (
                <>
                  <label className="text-xs text-muted-foreground">角色列表</label>
                  <div className="flex gap-2">
                    <Input value={roleQuery} onChange={(e) => setRoleQuery(e.target.value)} placeholder="按 ID/名称搜索角色" />
                    <Button variant="outline" onClick={loadRoles}>搜索</Button>
                  </div>
                  <div className="max-h-64 overflow-y-auto border rounded p-2 space-y-2">
                    {roles.map((r) => (
                      <div
                        key={r.id}
                        className="p-2 rounded hover:bg-accent cursor-pointer text-sm"
                        onClick={() => {
                          setScopeId(r.id);
                          loadOverrides("ROLE", r.id);
                          loadResolved("", r.id);
                        }}
                      >
                        <div className="font-semibold">{r.name || "未命名"} </div>
                        <div className="text-xs text-muted-foreground break-all">{r.id}</div>
                        {r.user && <div className="text-xs text-indigo-400">用户: {r.user.nickname || r.user.id}</div>}
                      </div>
                    ))}
                    {roles.length === 0 && <div className="text-xs text-muted-foreground">暂无角色</div>}
                  </div>
                </>
              )}
              {scopeType === "PLAN" && (
                <>
                  <label className="text-xs text-muted-foreground">套餐列表</label>
                  <div className="max-h-64 overflow-y-auto border rounded p-2 space-y-2">
                    {plans.map((p) => (
                      <div
                        key={p.id}
                        className="p-2 rounded hover:bg-accent cursor-pointer text-sm"
                        onClick={() => {
                          setScopeId(p.id);
                          loadOverrides("PLAN", p.id);
                        }}
                      >
                        <div className="font-semibold">{p.name || p.code}</div>
                        <div className="text-xs text-muted-foreground break-all">{p.id}</div>
                      </div>
                    ))}
                    {plans.length === 0 && <div className="text-xs text-muted-foreground">暂无套餐</div>}
                  </div>
                  <div className="space-y-2 border-t pt-2">
                    <div className="text-xs text-muted-foreground">新增套餐</div>
                    <div className="flex gap-2">
                      <Input value={planForm.code} onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })} placeholder="code" />
                      <Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="name" />
                      <Button variant="outline" onClick={createPlan}>创建</Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>当前能力状态</CardTitle>
            <CardDescription>开关总览：开 / 关（保存即时生效）</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 rounded-lg border bg-green-500/5 text-green-500">
              <div className="text-sm uppercase tracking-wide">已开启</div>
              <div className="text-2xl font-bold">{stateStats.on}</div>
            </div>
            <div className="p-3 rounded-lg border bg-red-500/5 text-red-500">
              <div className="text-sm uppercase tracking-wide">已关闭</div>
              <div className="text-2xl font-bold">{stateStats.off}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>能力列表</CardTitle>
            <CardDescription>点击切换：开 ↔ 关（保存后立即生效）</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedDefs.map((cap) => {
              const state = overrides[cap.key] || "off";
              const color = state === "on" ? "text-green-500" : "text-red-500";
              return (
                <Card key={cap.key} className="border-muted">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">{cap.name || cap.key}</div>
                        <div className="text-xs text-muted-foreground">{cap.key}</div>
                      </div>
                      <span className={`text-xs font-mono uppercase ${color}`}>{state}</span>
                    </div>
                    <div className="text-sm text-muted-foreground min-h-[32px]">{cap.description}</div>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-mono uppercase ${color}`}>{state}</span>
                      <Button variant="outline" size="sm" onClick={() => toggleState(cap.key)}>切换</Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </CardContent>
        </Card>

        {(scopeType === "USER" || scopeType === "ROLE") && (
          <Card>
            <CardHeader>
              <CardTitle>解析结果</CardTitle>
              <CardDescription>当前 scope 的最终能力集</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {resolved.map((c) => (
                <span key={c} className="px-2 py-1 rounded border text-xs">{c}</span>
              ))}
              {resolved.length === 0 && <div className="text-sm text-muted-foreground">无解析结果或未加载</div>}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
