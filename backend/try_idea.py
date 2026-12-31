"""Helper, not on class diagram · tries "Make something up" by hand with the real Gemini, on the test account's mock kitchen: python -m backend.try_idea [how many] [--request "No mushrooms"] [--aim 900]. It uses the key's real limit."""

from __future__ import annotations

import argparse
import json

from . import gemini, recipe_idea
from .database import read_seed
from .meal_aim import Aim, half_up
from .mock_accounts import with_dates

MOST = 5


def mock_wishes(requests=(), kcal=None):
    """What the app would ask for the test account with no foods picked: the 2 families that go off soonest. kcal is the aim for one portion, with protein in the same share of the daily goals."""
    shared = read_seed("shared")
    items, families = list(shared["foodItems"].values()), list(shared["foodFamilies"].values())
    text = with_dates(json.dumps(read_seed("mock-test")))
    mine = {name: list(rows.values()) for name, rows in json.loads(text).items()}
    usable = recipe_idea.kitchen(mine["foodBatches"], items, families)
    first = list(dict.fromkeys(food["family"]["familyId"] for food in usable.values()))[:2]
    owned = [row["cookwareId"] for row in mine["cookwareItems"] if row["owned"]]
    goal = mine["macroGoals"][0]
    aim = Aim(kcal, half_up(kcal * goal["dailyProteinGrams"] / goal["dailyEnergyKcal"])) if kcal else None
    return recipe_idea.Wishes(mine["foodBatches"], items, families, first, owned, None, list(requests), aim=aim, profiles=shared["nutritionProfiles"].values())


def _ask(settings, wishes, extra):
    """One question. A second one has an extra part, and may fail: the first answer still counts."""
    if extra:
        print(f"\n--- PanPan asks once more ---\n{extra}")
    try:
        answer = gemini.ask(settings, wishes.instructions(), [*wishes.parts(), *([extra] if extra else [])], wishes.schema(), "medium", gemini.PATIENCE if extra else recipe_idea.PATIENCE)
    except gemini.AiProblem as problem:
        if not extra:
            raise
        print(f"Gemini gave no answer: {problem}")
        return None
    _show("Gemini's recipes", answer.get("recipes"))
    return answer


def _show(title, found):
    print(f"\n--- {title} ---\n{json.dumps(found, ensure_ascii=False, indent=2)}")


def _show_macros(recipes, wishes):
    """One portion of each, counted from the database's values."""
    print("\n--- One portion ---")
    for recipe in recipes:
        now = recipe_idea.portion(recipe, wishes)
        print(f"{recipe['title']}: " + (f"{now[0]:.0f} kcal, {now[1]:.0f} g protein" if now else "not known"))


def main(arguments=None):
    parser = argparse.ArgumentParser(description="Asks the real Gemini to make recipes up from the mock kitchen. Every try uses the key's real limit.")
    parser.add_argument("tries", nargs="?", type=int, default=1, help=f"how many times to ask, 1 to {MOST}; each gives three recipes")
    parser.add_argument("--request", action="append", default=[], help='a request as in Settings, for example "No mushrooms"; can be repeated')
    parser.add_argument("--aim", type=int, metavar="KCAL", help="what one portion should come to, 300 to 2000 kcal, for example 900")
    options = parser.parse_args(arguments)
    if not 1 <= options.tries <= MOST:
        parser.error(f"how many must be 1 to {MOST}")
    if options.aim is not None and not 300 <= options.aim <= 2000:
        parser.error("the aim must be 300 to 2000 kcal")
    settings = gemini.ai_settings()
    if not settings:
        print("There is no GEMINI_API_KEY, so nothing was asked.")
        return 1
    print(f"This asks the real Gemini {options.tries} time(s), or up to twice that when recipes are refused or alike, and uses the key's real limit.")
    wishes = mock_wishes(options.request, options.aim)
    for number in range(1, options.tries + 1):
        print(f"\n===== Try {number} =====\n{wishes.parts()[1]}")
        try:
            good = recipe_idea.make_up(lambda extra: _ask(settings, wishes, extra), wishes, lambda: True, lambda problems: _show("Problems", problems))
        except gemini.AiProblem as problem:
            print(f"Gemini gave no answer: {problem}")
            continue
        _show("PanPan's versions", good)
        _show_macros(good, wishes)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
