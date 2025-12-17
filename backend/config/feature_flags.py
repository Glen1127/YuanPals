# backend/config/feature_flags.py
import os
from dataclasses import dataclass
from typing import Optional, Any
from database import db
from capabilities.capability_defs import CapabilityKey


@dataclass
class FeatureFlags:
    pure_chat: bool = True
    enable_memos: bool = False
    memos_add_enabled: bool = True
    memos_search_enabled: bool = True
    memos_dual_write_lite: bool = True
    memos_fallback_to_lite: bool = True
    memos_timeout_ms: int = 1500
    enable_fate_dlc: bool = False
    enable_worldline_dlc: bool = False
    worldline_mode: str = "soft"
    enable_worldline: bool = False
    enable_fate: bool = False
    enable_scheduler: bool = False
    enable_lite_memory: bool = True


_feature_flag_table_ready = False


async def _ensure_feature_flag_table() -> None:
    global _feature_flag_table_ready
    if _feature_flag_table_ready:
        return
    try:
        await db.execute_raw(
            '''
            CREATE TABLE IF NOT EXISTS "FeatureFlag" (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                "updatedAt" TIMESTAMP DEFAULT NOW()
            );
            '''
        )
    finally:
        _feature_flag_table_ready = True


async def _get_flag(key: str, default: bool) -> bool:
    await _ensure_feature_flag_table()
    try:
        rows = await db.query_raw('SELECT value FROM "FeatureFlag" WHERE key = $1 LIMIT 1;', key)
        if rows:
            raw_val = rows[0].get("value") if isinstance(rows[0], dict) else rows[0][0] if isinstance(rows[0], (list, tuple)) else None
            if isinstance(raw_val, str):
                return raw_val.lower() == "true"
    except Exception as e:
        print(f"⚠️ FeatureFlag query failed for {key}: {e}")
    return default


async def set_flag_value(key: str, value: Any) -> None:
    await _ensure_feature_flag_table()
    try:
        safe_key = key.replace("'", "''")
        if isinstance(value, bool):
            safe_val = "true" if value else "false"
        else:
            safe_val = str(value)
        await db.execute_raw(
            f'''
            INSERT INTO "FeatureFlag"(key, value, "updatedAt")
            VALUES ('{safe_key}', '{safe_val}', NOW())
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW();
            '''
        )
    except Exception as e:
        print(f"⚠️ FeatureFlag upsert failed for {key}: {e}")


async def _get_flag_int(key: str, default: int) -> int:
    await _ensure_feature_flag_table()
    try:
        rows = await db.query_raw('SELECT value FROM "FeatureFlag" WHERE key = $1 LIMIT 1;', key)
        if rows:
            raw_val = rows[0].get("value") if isinstance(rows[0], dict) else rows[0][0] if isinstance(rows[0], (list, tuple)) else None
            if isinstance(raw_val, str) and raw_val.isdigit():
                return int(raw_val)
    except Exception as e:
        print(f"⚠️ FeatureFlag int query failed for {key}: {e}")
    return default


async def resolve_feature_flags(user_id: str = "", role_id: str = "", memos_default: Optional[bool] = None) -> FeatureFlags:
    """
    解析用户/角色的特性开关。当前版本使用全局开关，可扩展按用户/角色区分。
    """
    default_pure = True
    default_memos = memos_default if memos_default is not None else os.getenv("MEMOS_ENABLED", "false").lower() == "true"
    default_memos_add = True
    default_memos_search = True
    default_memos_dual = True
    default_memos_fallback = True
    default_memos_timeout_ms = 1500
    default_fate_dlc = False
    default_worldline_dlc = False
    default_worldline_mode = "soft"
    default_worldline = False
    default_fate = False
    default_scheduler = False
    default_lite_memory = True

    pure_chat = await _get_flag("PURE_CHAT", default_pure)
    enable_memos = await _get_flag("MEMOS_ENABLED", default_memos)
    memos_add_enabled = await _get_flag("MEMOS_ADD_ENABLED", default_memos_add)
    memos_search_enabled = await _get_flag("MEMOS_SEARCH_ENABLED", default_memos_search)
    memos_dual_write_lite = await _get_flag("MEMOS_DUAL_WRITE_LITE", default_memos_dual)
    memos_fallback_to_lite = await _get_flag("MEMOS_FALLBACK_TO_LITE", default_memos_fallback)
    memos_timeout_ms = await _get_flag_int("MEMOS_TIMEOUT_MS", default_memos_timeout_ms)
    enable_fate_dlc = await _get_flag("FATE_DLC_ENABLED", default_fate_dlc)
    enable_worldline_dlc = await _get_flag("WORLDLINE_DLC_ENABLED", default_worldline_dlc)
    worldline_mode_val = default_worldline_mode
    try:
        rows = await db.query_raw('SELECT value FROM "FeatureFlag" WHERE key = $1 LIMIT 1;', "WORLDLINE_MODE")
        if rows:
            raw_val = rows[0].get("value") if isinstance(rows[0], dict) else rows[0][0] if isinstance(rows[0], (list, tuple)) else None
            if isinstance(raw_val, str):
                worldline_mode_val = raw_val
    except Exception as e:
        print(f"⚠️ FeatureFlag query failed for WORLDLINE_MODE: {e}")
    enable_worldline = await _get_flag("WORLDLINE_ENABLED", default_worldline)
    enable_fate = await _get_flag("FATE_ENABLED", default_fate)
    enable_scheduler = await _get_flag("SCHEDULER_ENABLED", default_scheduler)
    enable_lite_memory = await _get_flag("LITE_MEMORY_ENABLED", default_lite_memory)

    return FeatureFlags(
        pure_chat=pure_chat,
        enable_memos=enable_memos,
        memos_add_enabled=memos_add_enabled,
        memos_search_enabled=memos_search_enabled,
        memos_dual_write_lite=memos_dual_write_lite,
        memos_fallback_to_lite=memos_fallback_to_lite,
        memos_timeout_ms=memos_timeout_ms,
        enable_fate_dlc=enable_fate_dlc,
        enable_worldline_dlc=enable_worldline_dlc,
        worldline_mode=worldline_mode_val,
        enable_worldline=enable_worldline,
        enable_fate=enable_fate,
        enable_scheduler=enable_scheduler,
        enable_lite_memory=enable_lite_memory,
    )


def feature_flags_from_capabilities(cap_set: set) -> FeatureFlags:
    """
    将 capability set 映射为 FeatureFlags。
    """
    cap_strs = {str(c) for c in cap_set}
    enable_memos = CapabilityKey.MEMORY_MEMOS.value in cap_strs
    enable_fate_dlc = CapabilityKey.FATE_TINT.value in cap_strs
    enable_worldline_dlc = CapabilityKey.WORLDLINE_SOFT.value in cap_strs or CapabilityKey.WORLDLINE_HARD.value in cap_strs
    worldline_mode_val = "hard" if CapabilityKey.WORLDLINE_HARD.value in cap_strs else "soft"

    return FeatureFlags(
        pure_chat=True,
        enable_memos=enable_memos,
        memos_add_enabled=enable_memos,
        memos_search_enabled=enable_memos,
        memos_dual_write_lite=True,
        memos_fallback_to_lite=True,
        memos_timeout_ms=1500,
        enable_fate_dlc=enable_fate_dlc,
        enable_worldline_dlc=enable_worldline_dlc,
        worldline_mode=worldline_mode_val,
        enable_worldline=enable_worldline_dlc,
        enable_fate=enable_fate_dlc,
        enable_scheduler=False,
        enable_lite_memory=True,
    )
