# Change: Strengthen MemOS Product API metadata guardrails for role/worldline isolation

## Why
- Avoid不同角色/世界线混写记忆，确保向量/图存储携带上下文元数据。
- 提供过滤与调试能力，便于排查和抽样验证。

## What Changes
- `/product/add` 校验并持久化 role/worldline/doc_path 等元数据，缺失时 4xx。
- `/product/search` 支持 role_id/worldline_id/doc_path 过滤并在结果返回元数据。
- 元数据写入向量 payload 与图节点；新增 `/product/inspect` 用于查看存储。

## Impact
- Affected specs: memos-product-api
- Affected code: memos/api/product_models.py, memos/api/routers/product_router.py, memos/mem_os/core.py, memos/mem_os/product.py, memos/memories/textual/item.py (metadata usage)
