import asyncio
import json
import os
import sys
import unittest
from unittest.mock import AsyncMock, patch

# Allow running the test directly (python test_llm_engine.py) by adding backend to sys.path
CURRENT_DIR = os.path.dirname(__file__)
BACKEND_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from engines.llm_engine import llm_engine


class FakeMessage:
    def __init__(self, content: str) -> None:
        self.content = content


class FakeChoice:
    def __init__(self, message: FakeMessage) -> None:
        self.message = message


class FakeResponse:
    def __init__(self, content: str) -> None:
        self.choices = [FakeChoice(FakeMessage(content))]


class TestLLMEngineExtractFacts(unittest.IsolatedAsyncioTestCase):
    async def test_extract_facts_parses_valid_json(self) -> None:
        facts_payload = {
            "facts": [
                {
                    "content": "明天上午面試",
                    "category": "日程",
                    "confidence": 3,
                    "trigger_at": "2025-12-09T09:00:00",
                }
            ]
        }
        with patch.object(
            llm_engine.client.chat.completions,
            "create",
            new=AsyncMock(return_value=FakeResponse(json.dumps(facts_payload))),
        ) as mock_create:
            result = await llm_engine.extract_facts("明天上午面試")

        # LLM call should include current time hint
        prompt_used = mock_create.call_args.kwargs["messages"][0]["content"]
        self.assertIn("當前時間", prompt_used)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["content"], "明天上午面試")
        self.assertEqual(result[0]["trigger_at"], "2025-12-09T09:00:00")

    async def test_extract_facts_handles_invalid_json(self) -> None:
        with patch.object(
            llm_engine.client.chat.completions,
            "create",
            new=AsyncMock(return_value=FakeResponse("not-json")),
        ):
            result = await llm_engine.extract_facts("亂寫的內容")
        self.assertEqual(result, [])


if __name__ == "__main__":
    asyncio.run(unittest.main())
