"""Helper, not on class diagram · the data API: each account's own records, and the foods, recipes and nutrition values everyone shares."""

from __future__ import annotations

import json
import re

from flask import Blueprint, jsonify, request

from .accounts import current_account
from .database import add_starter_records, get_database, shared_list, to_text
from .mock_accounts import refresh_test_account

records = Blueprint("records", __name__, url_prefix="/api")

SHARED_COLLECTIONS = ("foodFamilies", "foodItems")  # part of the app's data, but the same for everyone: read only
COLLECTION = re.compile(r"[A-Za-z]{1,40}")
MAX_ID = 100
MAX_CHANGES = 5_000  # in one request
MAX_CHANGES_SIZE = 4 * 1024 * 1024  # and its bytes: a whole kitchen can change at once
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
    try:
        with get_database() as database:
            _save(database, account_id, collection, record_id, record)
    except AccountFull:
        return jsonify(error="This account is full"), 507
    return jsonify(saved=True)


@records.delete("/data/<collection>/<record_id>")
def remove_record(collection, record_id):
    account_id, refusal = _account(collection)
    if refusal:
        return refusal
    with get_database() as database:
        removed = _remove(database, account_id, collection, record_id)
    return jsonify(removed=removed)


@records.post("/data/changes")
def save_changes():
    """Several records at once, all of them or none: { changes: [{ method: "PUT", collection, id, record } or { method: "DELETE", collection, id }] }."""
    account_id, refusal = _account()
    if refusal:
        return refusal
    request.max_content_length = MAX_CHANGES_SIZE
    body = request.get_json(silent=True)
    changes = body.get("changes") if isinstance(body, dict) else None
    if not isinstance(changes, list) or len(changes) > MAX_CHANGES or not all(_is_change(change) for change in changes):
        return jsonify(error="Changes must be a list of records to save or remove"), 400
    for collection in {change["collection"] for change in changes}:
        _, refusal = _account(collection)
        if refusal:
            return refusal
    try:
        with get_database() as database:  # an error takes every change back
            for change in changes:
                if change["method"] == "PUT":
                    _save(database, account_id, change["collection"], change["id"], change["record"])
                else:
                    _remove(database, account_id, change["collection"], change["id"])
    except AccountFull:
        return jsonify(error="This account is full"), 507
    return jsonify(saved=True)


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


class AccountFull(Exception):
    """The account has as many records as it may have."""


def _is_change(change):
    return (
        isinstance(change, dict)
        and change.get("method") in ("PUT", "DELETE")
        and isinstance(change.get("collection"), str)
        and isinstance(change.get("id"), str)
        and 0 < len(change["id"]) <= MAX_ID
        and (change["method"] == "DELETE" or isinstance(change.get("record"), dict))
    )


def _save(database, account_id, collection, record_id, record):
    # An update keeps its seq, so a changed record keeps its place in the list
    changed = database.execute(
        "UPDATE account_records SET data = ? WHERE account_id = ? AND collection = ? AND record_id = ?",
        (to_text(record), account_id, collection, record_id),
    ).rowcount
    if changed:
        return
    count = database.execute("SELECT COUNT(*) FROM account_records WHERE account_id = ?", (account_id,)).fetchone()[0]
    if count >= MAX_RECORDS:
        raise AccountFull
    database.execute(
        "INSERT INTO account_records (account_id, collection, record_id, data) VALUES (?, ?, ?, ?) "
        "ON CONFLICT DO UPDATE SET data = excluded.data",
        (account_id, collection, record_id, to_text(record)),
    )


def _remove(database, account_id, collection, record_id):
    return bool(database.execute(
        "DELETE FROM account_records WHERE account_id = ? AND collection = ? AND record_id = ?",
        (account_id, collection, record_id),
    ).rowcount)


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
