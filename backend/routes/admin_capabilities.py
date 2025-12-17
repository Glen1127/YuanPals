import os
from quart import Blueprint, request, jsonify
from capabilities.capability_defs import CAPABILITIES
from capabilities.capability_resolver import resolve_capabilities
from database import db

admin_caps_bp = Blueprint("admin_caps", __name__, url_prefix="/api/admin/capabilities")


def _check_token(req) -> bool:
    token = os.getenv("ADMIN_TOKEN") or ""
    if not token:
        return True  # 开发环境默认放行
    header = req.headers.get("X-Admin-Token", "")
    return header == token


@admin_caps_bp.before_request
async def _auth():
    if not _check_token(request):
        return jsonify({"error": "unauthorized"}), 401


@admin_caps_bp.route("/defs", methods=["GET"])
async def list_defs():
    defs = [
        {"key": c.key.value if hasattr(c.key, "value") else str(c.key), "name": c.name, "description": c.description, "tier": c.tier}
        for c in CAPABILITIES
    ]
    return jsonify({"capabilities": defs})


@admin_caps_bp.route("/overrides", methods=["GET"])
async def list_overrides():
    scope_type = request.args.get("scopeType")
    scope_id = request.args.get("scopeId")
    if not scope_type or not scope_id:
        return jsonify({"error": "scopeType and scopeId required"}), 400
    rows = await db.capabilityoverride.find_many(where={"scopeType": scope_type, "scopeId": scope_id})
    return jsonify({"overrides": rows or []})


@admin_caps_bp.route("/overrides/upsert", methods=["POST"])
async def upsert_override():
    data = await request.get_json()
    scope_type = (data or {}).get("scopeType")
    scope_id = (data or {}).get("scopeId")
    capability_key = (data or {}).get("capabilityKey")
    enabled = (data or {}).get("enabled")
    meta = (data or {}).get("meta")
    if not all([scope_type, scope_id, capability_key]):
        return jsonify({"error": "missing fields"}), 400
    if not isinstance(enabled, bool):
        return jsonify({"error": "enabled must be boolean"}), 400
    try:
        row = await db.capabilityoverride.upsert(
            where={
                "scopeType_scopeId_capabilityKey": {
                    "scopeType": scope_type,
                    "scopeId": scope_id,
                    "capabilityKey": capability_key,
                }
            },
            data={
                "create": {
                    "scopeType": scope_type,
                    "scopeId": scope_id,
                    "capabilityKey": capability_key,
                    "enabled": enabled,
                    "meta": meta if meta is not None else {},
                },
                "update": {"enabled": enabled, "meta": meta if meta is not None else {}},
            },
        )
        return jsonify({"override": row})
    except Exception as e:
        return jsonify({"error": f"upsert failed: {e}"}), 500


@admin_caps_bp.route("/overrides/batch_upsert", methods=["POST"])
async def batch_upsert():
    data = await request.get_json() or {}
    scope_type = data.get("scopeType")
    scope_id = data.get("scopeId")
    items = data.get("items") or []
    if not scope_type or not scope_id:
        return jsonify({"error": "scopeType and scopeId required"}), 400
    try:
        results = []
        for item in items:
            ck = item.get("capabilityKey")
            enabled = item.get("enabled")
            meta = item.get("meta")
            if not ck or not isinstance(enabled, bool):
                continue
            row = await db.capabilityoverride.upsert(
                where={
                    "scopeType_scopeId_capabilityKey": {
                        "scopeType": scope_type,
                        "scopeId": scope_id,
                        "capabilityKey": ck,
                    }
                },
                data={
                    "create": {
                        "scopeType": scope_type,
                        "scopeId": scope_id,
                        "capabilityKey": ck,
                        "enabled": enabled,
                        "meta": meta if meta is not None else {},
                    },
                    "update": {"enabled": enabled, "meta": meta if meta is not None else {}},
                },
            )
            results.append(row)
        return jsonify({"overrides": results})
    except Exception as e:
        return jsonify({"error": f"batch upsert failed: {e}"}), 500


@admin_caps_bp.route("/resolve", methods=["GET"])
async def resolve_caps():
    user_id = request.args.get("userId") or ""
    role_id = request.args.get("roleId") or ""
    caps = await resolve_capabilities(user_id, role_id)
    return jsonify({"capabilities": list(caps)})


@admin_caps_bp.route("/plans", methods=["GET"])
async def list_plans():
    plans = await db.plan.find_many()
    return jsonify({"plans": plans})


@admin_caps_bp.route("/plans", methods=["POST"])
async def create_plan():
    data = await request.get_json() or {}
    code = data.get("code")
    name = data.get("name") or code
    if not code:
        return jsonify({"error": "code required"}), 400
    try:
        plan = await db.plan.create(data={"code": code, "name": name})
        return jsonify({"plan": plan})
    except Exception as e:
        return jsonify({"error": f"create plan failed: {e}"}), 500


@admin_caps_bp.route("/user-plan", methods=["POST"])
async def set_user_plan():
    data = await request.get_json() or {}
    user_id = data.get("userId")
    plan_id = data.get("planId")
    expires_at = data.get("expiresAt")
    if not user_id or not plan_id:
        return jsonify({"error": "userId and planId required"}), 400
    try:
        result = await db.userplan.upsert(
            where={"userId": user_id},
            data={
                "create": {
                    "user": {"connect": {"id": user_id}},
                    "plan": {"connect": {"id": plan_id}},
                    "expiresAt": expires_at,
                },
                "update": {"plan": {"connect": {"id": plan_id}}, "expiresAt": expires_at},
            },
        )
        return jsonify({"userPlan": result})
    except Exception as e:
        return jsonify({"error": f"user plan update failed: {e}"}), 500


@admin_caps_bp.route("/users", methods=["GET"])
async def list_users():
    query = (request.args.get("query") or "").strip()
    take = int(request.args.get("take") or 100)
    take = max(1, min(take, 200))
    where = {}
    if query:
        where = {"OR": [{"id": {"contains": query}}, {"nickname": {"contains": query}}]}
    try:
        users = await db.user.find_many(
            where=where,
            include={"role": True, "userPlan": {"include": {"plan": True}}},
            take=take,
            order={"createdAt": "desc"},
        )
        return jsonify({"users": users})
    except Exception as e:
        return jsonify({"error": f"list users failed: {e}"}), 500


@admin_caps_bp.route("/roles", methods=["GET"])
async def list_roles():
    query = (request.args.get("query") or "").strip()
    take = int(request.args.get("take") or 20)
    where = {}
    if query:
        where = {"OR": [{"id": {"contains": query}}, {"name": {"contains": query}}]}
    try:
        roles = await db.role.find_many(
            where=where,
            include={"user": True},
            take=take,
            order={"createdAt": "desc"},
        )
        return jsonify({"roles": roles})
    except Exception as e:
        return jsonify({"error": f"list roles failed: {e}"}), 500
