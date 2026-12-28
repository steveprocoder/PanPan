"""Helper, not on class diagram · the data API: each account's own records, and the foods, recipes and nutrition values everyone shares."""

from __future__ import annotations

import json
import re

from flask import Blueprint, jsonify, request

from .accounts import current_account
from .database import add_new_cookware, add_starter_records, get_database, shared_list, to_text
from .mock_accounts import refresh_test_account

records = Blueprint("records", __name__, url_prefix="/api")

SHARED_COLLECTIONS = ("foodFamilies", "foodItems")  # part of the app's data, but the same for everyone: read only
COLLECTION = re.compile(r"[A-Za-z]{1,40}")
MAX_ID = 100
MAX_RECORDS = 20_000  # per account, so one account can't fill the Pi's disk


# ---- shared: anyone may read them, nobody can change them here ----

@records.get("/recipes")
def list_recipes():
    return jsonify(shared_list("recipes"))


@records.get("/nutrition")
def list_nutrition():
    return jsonify(shared_list("nutritionProfiles"))


# ---- an account's own data ----

@records.get("/data")
def load_everything():
    """Every collection at once, so the app loads with one request: { collection: [records] }, oldest first."""
    account_id, refusal = _account()
    if refusal:
        return refusal
    refresh_test_account(account_id)
    add_new_cookware(get_database(), account_id)
    collections = {name: shared_list(name) for name in SHARED_COLLECTIONS}
    rows = get_database().execute(
        "SELECT collection, data FROM account_records WHERE account_id = ? ORDER BY seq", (account_id,)
    )
    for row in rows:
        collections.setdefault(row["collection"], []).append(json.loads(row["data"]))
    return jsonify(collections)


@records.put("/data/<collection>/<record_id>")
def save_record(collection, record_id):
    account_id, refusal = _account(collection)
    if refusal:
        return refusal
    record = request.get_json(silent=True)
    if not isinstance(record, dict) or len(record_id) > MAX_ID:
        return jsonify(error="A record must be a JSON object with a short id"), 400
    database = get_database()
    with database:
        # An update keeps its seq, so a changed record keeps its place in the list
        changed = database.execute(
            "UPDATE account_records SET data = ? WHERE account_id = ? AND collection = ? AND record_id = ?",
            (to_text(record), account_id, collection, record_id),
        ).rowcount
        if not changed:
            count = database.execute(
                "SELECT COUNT(*) FROM account_records WHERE account_id = ?", (account_id,)
            ).fetchone()[0]
            if count >= MAX_RECORDS:
                return jsonify(error="This account is full"), 507
            database.execute(
                "INSERT INTO account_records (account_id, collection, record_id, data) VALUES (?, ?, ?, ?) "
                "ON CONFLICT DO UPDATE SET data = excluded.data",
                (account_id, collection, record_id, to_text(record)),
            )
    return jsonify(saved=True)


@records.delete("/data/<collection>/<record_id>")
def remove_record(collection, record_id):
    account_id, refusal = _account(collection)
    if refusal:
        return refusal
    with get_database() as database:
        removed = database.execute(
            "DELETE FROM account_records WHERE account_id = ? AND collection = ? AND record_id = ?",
            (account_id, collection, record_id),
        ).rowcount
    return jsonify(removed=bool(removed))


@records.post("/data/reset")
def reset():
    """Everything this account has goes, and it starts again with an empty kitchen. The test account gets its mock data back."""
    account_id, refusal = _account()
    if refusal:
        return refusal
    if refresh_test_account(account_id, again=True):
        return jsonify(reset=True)
    with get_database() as database:
        database.execute("DELETE FROM account_records WHERE account_id = ?", (account_id,))
        add_starter_records(database, account_id)
    return jsonify(reset=True)


def _account(collection=None):
    """(account id, None), or (None, the answer that refuses the request)."""
    account = current_account()
    if not account:
        return None, (jsonify(error="Log in first"), 401)
    if collection in SHARED_COLLECTIONS:
        return None, (jsonify(error="Everyone shares these: they can't be changed"), 403)
    if collection is not None and not COLLECTION.fullmatch(collection):
        return None, (jsonify(error="Unknown collection"), 404)
    return account["id"], None
