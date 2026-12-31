"""Helper, not on class diagram · what one portion of a made-up recipe should come to: what is left of the daily goals on the phone's day, shared over the meals still to come."""

from __future__ import annotations

import math
import re
from datetime import datetime
from typing import NamedTuple

LEAST, MOST = 0.20, 0.45  # of a daily goal: a day that is over still gets a lighter meal, never nothing, and one meal is never most of a day
LEAST_KCAL = 300
MEALS_LEFT = ((11, 3), (16, 2), (24, 1))  # (before this hour, how many meals are left)
LOCAL_TIME = re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d")


class Aim(NamedTuple):
    kcal: int
    protein: int  # grams


def local_time(value):
    """The phone's own date and time, as eatenAt is saved: '2026-03-02T18:00:00', with no time zone. None when it is anything else."""
    if not isinstance(value, str) or not LOCAL_TIME.fullmatch(value):
        return None
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return None


def meal_aim(now, profile, goals, entries):
    """The Aim, or None: without the phone's time, with Macro tracking off, or without saved goals. The app saves the records, so they can hold anything."""
    goal = goals[0] if goals else {}
    kcal, protein = _amount(goal.get("dailyEnergyKcal")), _amount(goal.get("dailyProteinGrams"))
    if now is None or profile.get("macroTrackingEnabled") is False or not kcal or protein is None:
        return None
    eaten = [entry.get("macroSnapshot") for entry in entries if isinstance(entry.get("eatenAt"), str) and entry["eatenAt"][:10] == now.date().isoformat()]
    eaten = [values for values in eaten if isinstance(values, dict)]
    meals = next(left for hour, left in MEALS_LEFT if now.hour < hour)

    def share(goal_amount, name, round_to):
        # Each entry counts as My Macros shows it (daily-totals.js): whole kcal, and tenths of a gram
        left = goal_amount - sum(half_up((_amount(values.get(name)) or 0) * round_to) / round_to for values in eaten)
        return min(max(left / meals, goal_amount * LEAST), goal_amount * MOST)

    return Aim(half_up(max(share(kcal, "energyKcal", 1), LEAST_KCAL)), half_up(share(protein, "proteinGrams", 10)))


def _amount(value):
    return value if type(value) in (int, float) and 0 <= value < 1e6 else None  # not True, not NaN


def half_up(value):
    """As Math.round does in the app: Python's own round() makes 58.5 into 58."""
    return math.floor(value + 0.5)
