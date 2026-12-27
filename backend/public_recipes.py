"""Helper, not on class diagram · the recipes people made themselves and let others see. They are ordinary records in their maker's account (records.py)."""

from __future__ import annotations

import json

from flask import Blueprint, jsonify

from .accounts import current_account
from .database import get_database

public_recipes = Blueprint("public_recipes", __name__, url_prefix="/api")

MAX_RECIPES = 200  # the newest ones
MAX_SIZE = 40_000  # characters in one recipe, so nobody can make everyone's app slow
PARTS = {"recipeIngredients": ("ingredients", "ingredientId"), "recipeSteps": ("steps", "stepId")}

# isMine: a saved copy of someone else's recipe is never published again, and an id belongs to whoever used it first.
# The name comes from the maker's profile, so changing it changes it on every recipe.
PUBLIC = """
SELECT recipe.account_id, recipe.record_id, recipe.data, json_extract(profile.data, '$.displayName') AS name
FROM account_records AS recipe
JOIN account_records AS profile
  ON profile.account_id = recipe.account_id AND profile.collection = 'userProfiles' AND profile.record_id = 'user-1'
WHERE recipe.collection = 'recipes' AND recipe.record_id LIKE 'own-%' AND recipe.account_id != ?
  AND json_extract(recipe.data, '$.isMine') = 1 AND json_extract(recipe.data, '$.isPublic') = 1
  AND recipe.seq = (SELECT MIN(seq) FROM account_records WHERE collection = 'recipes' AND record_id = recipe.record_id)
ORDER BY recipe.seq DESC LIMIT ?
"""


@public_recipes.get("/public-recipes")
def list_public_recipes():
    """Everyone else's public recipes, newest first, each with its ingredients and steps. The frontend checks every field against its schemas."""
    account = current_account()
    if not account:
        return jsonify(error="Log in first"), 401
    rows = get_database().execute(PUBLIC, (account["id"], MAX_RECIPES)).fetchall()
    return jsonify([recipe for recipe in map(_whole_recipe, rows) if recipe])


def _whole_recipe(row):
    """The recipe as others may see it, or None when it isn't finished."""
    recipe, name = json.loads(row["data"]), row["name"]
    if not isinstance(name, str) or not name.strip() or "@" in name:  # an "@" may be an email: never show one
        return None
    if not isinstance(recipe.get("title"), str) or not recipe["title"].strip():
        return None
    link = recipe.get("sourceUrl")
    recipe.update(
        recipeId=row["record_id"], creatorName=name.strip(), isMine=False, saved=False,
        sourceUrl=link if isinstance(link, str) and link.startswith(("https://", "http://")) else None,
        ingredients=[], steps=[],
    )
    parts = get_database().execute(
        "SELECT collection, record_id, data FROM account_records WHERE account_id = ? "
        "AND collection IN ('recipeIngredients', 'recipeSteps') AND json_extract(data, '$.recipeId') = ? ORDER BY seq",
        (row["account_id"], row["record_id"]),
    )
    size = len(row["data"])
    for part in parts:
        size += len(part["data"])
        # A part is named after its recipe, so a saved copy can't overwrite a part of another one
        if part["record_id"].startswith(row["record_id"] + "-"):
            field, key = PARTS[part["collection"]]
            recipe[field].append({**json.loads(part["data"]), key: part["record_id"]})
    return recipe if recipe["ingredients"] and recipe["steps"] and size <= MAX_SIZE else None
