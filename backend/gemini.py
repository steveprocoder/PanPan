"""Helper, not on class diagram · asks Google's Gemini to read something and answer as data. The key is GEMINI_API_KEY, which deploy/setup-ai.sh puts on the Pi; never put it in Git."""

from __future__ import annotations

import base64
import json
import os
import time
import urllib.error
import urllib.request

ADDRESS = "https://generativelanguage.googleapis.com/v1beta/interactions"
VERSION = "2026-05-20"  # of the API, so a change on Google's side doesn't change the answers here
MODEL = "gemini-3.5-flash-lite"
WAIT = 55  # seconds; Cloudflare gives up on the whole request after 100
BUSY = {500, 502, 503, 504}
PATIENCE = 10  # seconds to keep trying while Google is busy


class AiProblem(Exception):
    """No answer. full is True when the key's limit is used up."""

    def __init__(self, message, full=False):
        super().__init__(message)
        self.full = full


def ai_settings():
    """The settings from the environment, or None without a key: then PanPan can't read links."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    return {"key": key, "model": os.environ.get("GEMINI_MODEL", "").strip() or MODEL} if key else None


def video_part(video, mime_type):
    return {"type": "video", "data": base64.b64encode(video).decode("ascii"), "mime_type": mime_type}


def ask(settings, instructions, parts, schema, thinking="low", patience=PATIENCE):
    """The answer, in the shape of the JSON schema. The shape is all Google promises: check every value. patience is how many seconds to keep trying while Google is busy. Raises AiProblem."""
    body = json.dumps({
        "model": settings["model"],
        "system_instruction": instructions,
        "input": [{"type": "text", "text": part} if isinstance(part, str) else part for part in parts],
        "response_format": {"type": "text", "mime_type": "application/json", "schema": schema},
        "generation_config": {"thinking_level": thinking, "max_output_tokens": 12_000},
        "store": False,  # Google keeps no copy for later calls
    }).encode()
    request = urllib.request.Request(ADDRESS, body, {"Content-Type": "application/json", "x-goog-api-key": settings["key"], "Api-Revision": VERSION})
    try:
        answer = _send(request, patience)
        if answer.get("status", "completed") != "completed":
            raise AiProblem(f"the answer is {answer['status']}")
        texts = [part["text"] for step in answer["steps"] if step["type"] == "model_output" for part in step["content"] if part["type"] == "text"]
        data = json.loads("".join(texts))
    except (KeyError, TypeError, AttributeError, ValueError) as error:
        raise AiProblem(f"an answer that can't be read: {type(error).__name__}") from error
    if not isinstance(data, dict):
        raise AiProblem("an answer that isn't an object")
    return data


def _send(request, patience):
    started = time.monotonic()
    while True:
        try:
            with urllib.request.urlopen(request, timeout=WAIT) as response:
                return json.loads(response.read())
        except urllib.error.HTTPError as error:
            error.close()
            waited = time.monotonic() - started
            if error.code in BUSY and waited < patience:  # often over in a moment
                time.sleep(2 if waited < PATIENCE else 5)
                continue
            raise AiProblem(f"Google answered {error.code}", full=error.code == 429) from error
        except OSError as error:
            raise AiProblem(type(error).__name__) from error
