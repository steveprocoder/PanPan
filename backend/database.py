"""Helper, not on class diagram · the SQLite database: its tables, one connection per request, and the seed data every visitor or new account starts from."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from flask import current_app, g

SEED_FOLDER = Path(__file__).resolve().parent / "seed"

# Records are kept as JSON, not one column per field: the schemas in the frontend are the only list of
# fields, so a new datapoint is still one line there (CLAUDE.md rule 7).
SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS account_records (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    collection TEXT NOT NULL,
    record_id TEXT NOT NULL,
    data TEXT NOT NULL,
    UNIQUE (account_id, collection, record_id)
);
CREATE INDEX IF NOT EXISTS account_records_by_id ON account_records (collection, record_id);
CREATE TABLE IF NOT EXISTS shared_records (
    collection TEXT NOT NULL,
    record_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (collection, record_id)
);
"""


def get_database():
    if "database" not in g:
        database = sqlite3.connect(current_app.config["DATABASE"])
        database.row_factory = sqlite3.Row
        database.execute("PRAGMA foreign_keys = ON")
        g.database = database
    return g.database


def close_database(_error=None):
    database = g.pop("database", None)
    if database is not None:
        database.close()


def init_database():
    """Makes the tables that are missing and brings the shared data up to date with seed/shared.json. Safe on every start."""
    database = get_database()
    database.executescript(SCHEMA)
    with database:
        for collection, records in read_seed("shared").items():
            for position, (record_id, record) in enumerate(records.items()):
                # Never deletes: someone's kitchen may still hold a food that left the file
                database.execute(
                    "INSERT INTO shared_records (collection, record_id, position, data) VALUES (?, ?, ?, ?) "
                    "ON CONFLICT DO UPDATE SET position = excluded.position, data = excluded.data",
                    (collection, record_id, position, to_text(record)),
                )


def add_starter_records(database, account_id):
    """An empty kitchen for an account that has none: its places, the cookware to tick and the default settings."""
    has_kitchen = database.execute(
        "SELECT 1 FROM account_records WHERE account_id = ? AND collection = 'inventoryStores'", (account_id,)
    ).fetchone()
    if has_kitchen:
        return
    for collection, rows in read_seed("starter").items():
        for record_id, record in rows.items():
            database.execute(
                "INSERT OR IGNORE INTO account_records (account_id, collection, record_id, data) VALUES (?, ?, ?, ?)",
                (account_id, collection, record_id, to_text(record)),
            )


def add_new_cookware(database, account_id):
    """Cookware PanPan has learned since this account was made, not ticked. One the person had typed in becomes PanPan's, and stays ticked."""
    kitchen = database.execute(
        "SELECT record_id, data FROM account_records WHERE account_id = ? AND collection = 'inventoryStores'", (account_id,)
    ).fetchone()
    if not kitchen:
        return
    store, known = json.loads(kitchen["data"]), read_seed("starter")["cookwareItems"]
    listed = store.get("cookwareIds") or []
    new = [record_id for record_id in known if record_id not in listed]
    if not new:
        return
    rows = database.execute("SELECT data FROM account_records WHERE account_id = ? AND collection = 'cookwareItems'", (account_id,))
    typed = {item["cookwareName"].lower(): item for item in (json.loads(row["data"]) for row in rows) if item.get("custom")}
    with database:
        for record_id in new:
            mine = typed.get(known[record_id]["cookwareName"])
            record = {**known[record_id], "owned": bool(mine and mine["owned"])}
            database.execute(
                "INSERT OR IGNORE INTO account_records (account_id, collection, record_id, data) VALUES (?, 'cookwareItems', ?, ?)",
                (account_id, record_id, to_text(record)),
            )
            if mine:
                listed = [other for other in listed if other != mine["cookwareId"]]
                database.execute(
                    "DELETE FROM account_records WHERE account_id = ? AND collection = 'cookwareItems' AND record_id = ?",
                    (account_id, mine["cookwareId"]),
                )
        store["cookwareIds"] = [*known, *(record_id for record_id in listed if record_id not in known)]
        database.execute(
            "UPDATE account_records SET data = ? WHERE account_id = ? AND collection = 'inventoryStores' AND record_id = ?",
            (to_text(store), account_id, kitchen["record_id"]),
        )


def read_seed(name):
    """{collection: {id: record}} from seed/<name>.json, which tools/export-seeds.mjs writes from the frontend's seed files."""
    return json.loads((SEED_FOLDER / f"{name}.json").read_text(encoding="utf-8"))


def shared_list(collection):
    rows = get_database().execute(
        "SELECT data FROM shared_records WHERE collection = ? ORDER BY position", (collection,)
    )
    return [json.loads(row["data"]) for row in rows]


def to_text(record):
    return json.dumps(record, ensure_ascii=False, separators=(",", ":"))
