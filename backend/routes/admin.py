import os
from quart import Blueprint, request, jsonify
from engines.llm_engine import llm_engine
from config.feature_flags import resolve_feature_flags, set_flag_value

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

ALLOWED_FLAGS = {
    "MEMOS_ENABLED",
    "MEMOS_ADD_ENABLED",
    "MEMOS_SEARCH_ENABLED",
    "MEMOS_DUAL_WRITE_LITE",
    "MEMOS_FALLBACK_TO_LITE",
    "MEMOS_TIMEOUT_MS",
    "PURE_CHAT",
    "WORLDLINE_ENABLED",
    "FATE_ENABLED",
    "SCHEDULER_ENABLED",
    "LITE_MEMORY_ENABLED",
}


@admin_bp.route("/feature-flags", methods=["GET"])
async def list_flags():
    """
    返回当前可配置的特性开关值（仅限允许列表）。
    """
    try:
        resolved = await resolve_feature_flags()
        flags = [
            {"key": "PURE_CHAT", "value": resolved.pure_chat},
            {"key": "MEMOS_ENABLED", "value": resolved.enable_memos},
            {"key": "MEMOS_ADD_ENABLED", "value": resolved.memos_add_enabled},
            {"key": "MEMOS_SEARCH_ENABLED", "value": resolved.memos_search_enabled},
            {"key": "MEMOS_DUAL_WRITE_LITE", "value": resolved.memos_dual_write_lite},
            {"key": "MEMOS_FALLBACK_TO_LITE", "value": resolved.memos_fallback_to_lite},
            {"key": "MEMOS_TIMEOUT_MS", "value": resolved.memos_timeout_ms},
            {"key": "WORLDLINE_ENABLED", "value": resolved.enable_worldline},
            {"key": "FATE_ENABLED", "value": resolved.enable_fate},
            {"key": "SCHEDULER_ENABLED", "value": resolved.enable_scheduler},
            {"key": "LITE_MEMORY_ENABLED", "value": resolved.enable_lite_memory},
        ]
    except Exception as e:
        return jsonify({"error": f"read flags failed: {e}"}), 500
    return jsonify({"flags": flags})


@admin_bp.route("/feature-flags", methods=["POST"])
async def update_flag():
    """
    更新指定的特性开关，当前仅支持 MEMOS_ENABLED。
    """
    data = await request.get_json()
    key = (data or {}).get("key")
    value = (data or {}).get("value")
    if key not in ALLOWED_FLAGS:
        return jsonify({"error": "unsupported feature flag"}), 400

    # 支持布尔与数字（超时）
    if key == "MEMOS_TIMEOUT_MS":
        try:
            int_val = int(value)
        except Exception:
            return jsonify({"error": "value must be int"}), 400
        try:
            await set_flag_value(key, int_val)
            return jsonify({"key": key, "value": int_val})
        except Exception as e:
            return jsonify({"error": f"update failed: {e}"}), 500
    else:
        if isinstance(value, bool):
            bool_val = value
        elif isinstance(value, str):
            bool_val = value.lower() == "true"
        else:
            return jsonify({"error": "value must be boolean"}), 400

    try:
        if key == "MEMOS_ENABLED":
            await llm_engine.set_feature_flag(key, "true" if bool_val else "false")
            latest = await llm_engine._is_memos_enabled(force_refresh=True)
        else:
            await set_flag_value(key, bool_val)
            latest = bool_val
        return jsonify({"key": key, "value": latest})
    except Exception as e:
        return jsonify({"error": f"update failed: {e}"}), 500
