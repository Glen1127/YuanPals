# backend/capabilities/capability_resolver.py
from typing import Dict, List, Set

from capabilities.capability_defs import CapabilityKey
from database import db

ScopePriority: List[str] = ["GLOBAL", "PLAN", "USER", "ROLE"]


async def _load_overrides(scope_type: str, scope_id: str) -> List[Dict]:
    try:
        rows = await db.capabilityoverride.find_many(where={"scopeType": scope_type, "scopeId": scope_id})
        return rows or []
    except Exception as e:
        print(f"⚠️ capability_resolver override query failed scope={scope_type}:{scope_id} err={e}")
        return []


async def resolve_capabilities(user_id: str = "", role_id: str = "") -> Set[str]:
    """
    解析能力集合：
    - 默认：chat.pure + memory.lite
    - 叠加覆盖：GLOBAL < PLAN < USER < ROLE
    - 依赖：memory.memos 自动包含 memory.lite；worldline.hard 覆盖 soft
    """
    caps: Set[str] = {CapabilityKey.CHAT_PURE.value, CapabilityKey.MEMORY_LITE.value}

    # 计划
    plan_id = None
    try:
        user_plan = await db.userplan.find_unique(where={"userId": user_id})
        plan_id = getattr(user_plan, "planId", None) if user_plan else None
    except Exception as e:
        print(f"⚠️ capability_resolver user plan query failed: {e}")

    # 覆盖收集
    overrides: Dict[str, List[Dict]] = {
        "GLOBAL": await _load_overrides("GLOBAL", "GLOBAL"),
        "PLAN": await _load_overrides("PLAN", plan_id) if plan_id else [],
        "USER": await _load_overrides("USER", user_id) if user_id else [],
        "ROLE": await _load_overrides("ROLE", role_id) if role_id else [],
    }

    # 应用覆盖
    for scope in ScopePriority:
        for ov in overrides.get(scope, []):
            key = ov.get("capabilityKey")
            enabled = ov.get("enabled")
            if not key:
                continue
            if enabled:
                caps.add(key)
            else:
                caps.discard(key)

    # 依赖/互斥处理
    if CapabilityKey.MEMORY_MEMOS.value in caps:
        caps.add(CapabilityKey.MEMORY_LITE.value)
    if CapabilityKey.WORLDLINE_HARD.value in caps:
        caps.add(CapabilityKey.WORLDLINE_SOFT.value)

    return caps
