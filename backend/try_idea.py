"""Helper, not on class diagram · tries "Make something up" by hand with the real Gemini, on the test account's mock kitchen: python -m backend.try_idea [how many] [--request "No mushrooms"]. It uses the key's real limit."""

from __future__ import annotations

import argparse
import json
from datetime import date, timedelta

from . import gemini, recipe_idea
from .database import read_seed
from .mock_accounts import DAYS

MOST = 5


def mock_wishes(requests=()):
    """What the app would ask for the test account with no foods picked: the 2 families that go off soonest."""
    shared = read_seed("shared")
    items, families = list(shared["foodItems"].values()), list(shared["foodFamilies"].values())
    text = DAYS.sub(lambda found: f'"{date.today() + timedelta(days=int(found[1]))}"', json.dumps(read_seed("mock-test")))
    mine = {name: list(rows.values()) for name, rows in json.loads(text).items()}
    usable = recipe_idea.kitchen(mine["foodBatches"], items, families)
    first = list(dict.fromkeys(food["family"]["familyId"] for food in usable.values()))[:2]
    owned = [row["cookwareId"] for row in mine["cookwareItems"] if row["owned"]]
    return recipe_idea.Wishes(mine["foodBatches"], items, families, first, owned, None, list(requests))


def _ask(settings, wishes, extra):
    """One question. A second one has an extra part, and may fail: the first answer still counts."""
    if extra:
        print(f"\n--- PanPan asks once more ---\n{extra}")
    try:
        answer = gemini.ask(settings, recipe_idea.IDEAS, [*wishes.parts(), *([extra] if extra else [])], wishes.schema(), "medium", gemini.PATIENCE if extra else recipe_idea.PATIENCE)
    except gemini.AiProblem as problem:
        if not extra:
            raise
        print(f"Gemini gave no answer: {problem}")
        return None
    _show("Gemini's recipes", answer.get("recipes"))
    return answer


def _show(title, found):
    print(f"\n--- {title} ---\n{json.dumps(found, ensure_ascii=False, indent=2)}")


def main(arguments=None):
    parser = argparse.ArgumentParser(description="Asks the real Gemini to make recipes up from the mock kitchen. Every try uses the key's real limit.")
    parser.add_argument("tries", nargs="?", type=int, default=1, help=f"how many times to ask, 1 to {MOST}; each gives three recipes")
    parser.add_argument("--request", action="append", default=[], help='a request as in Settings, for example "No mushrooms"; can be repeated')
    options = parser.parse_args(arguments)
    if not 1 <= options.tries <= MOST:
        parser.error(f"how many must be 1 to {MOST}")
    settings = gemini.ai_settings()
    if not settings:
        print("There is no GEMINI_API_KEY, so nothing was asked.")
        return 1
    print(f"This asks the real Gemini {options.tries} time(s), or up to twice that when recipes are refused or alike, and uses the key's real limit.")
    wishes = mock_wishes(options.request)
    for number in range(1, options.tries + 1):
        print(f"\n===== Try {number} =====\n{wishes.parts()[1]}")
        try:
            good = recipe_idea.make_up(lambda extra: _ask(settings, wishes, extra), wishes, lambda: True, lambda problems: _show("Problems", problems))
        except gemini.AiProblem as problem:
            print(f"Gemini gave no answer: {problem}")
            continue
        _show("PanPan's versions", good)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
