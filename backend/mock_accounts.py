"""Helper, not on class diagram · the mock accounts every database has, on every branch: "test" to log in with, and "mia", whose public recipes everyone sees."""

from __future__ import annotations

import re
import secrets
import uuid
from datetime import date, timedelta

from flask import current_app
from werkzeug.security import check_password_hash, generate_password_hash

from .database import get_database, read_seed, to_text

# Neither is an email, so nobody can sign up as them and no password link is ever sent (passwords.py)
TEST, MAKER = "test", "mia"
TEST_PASSWORD = "test"  # not a secret: the account holds only mock data
DAYS = re.compile(r'"inDays\((-?\d+)\)(T\d\d:\d\d:\d\d)?"')  # a day, and the time if it has one (tools/seed-files.js writes them)


def add_mock_accounts():
    """On every start. What is there already stays, so Mia's recipes keep their place and people's copies stay copies."""
    database = get_database()
    with database:
        for name, password in ((TEST, TEST_PASSWORD), (MAKER, None)):
            account = database.execute("SELECT id, password_hash FROM accounts WHERE email = ?", (name,)).fetchone()
            if account and (password is None or check_password_hash(account["password_hash"], password)):
                continue
            password_hash = generate_password_hash(
                password or secrets.token_urlsafe(32), method=current_app.config["PASSWORD_METHOD"]
            )
            database.execute(
                "INSERT INTO accounts (id, email, password_hash, created_at) VALUES (?, ?, ?, '') "
                "ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash",
                (str(uuid.uuid4()), name, password_hash),
            )
        _write(database, MAKER)
    refresh_test_account()


def refresh_test_account(account_id=None, again=False):
    """Puts the test account's mock data back, once a day (so its food isn't all out of date) or when asked. Any other account is left alone."""
    database, today = get_database(), date.today().isoformat()
    test = database.execute("SELECT id, created_at FROM accounts WHERE email = ?", (TEST,)).fetchone()
    if not test or account_id not in (None, test["id"]):
        return False
    if again or test["created_at"] != today:
        with database:
            database.execute("DELETE FROM account_records WHERE account_id = ?", (test["id"],))
            _write(database, TEST)
            database.execute("UPDATE accounts SET created_at = ? WHERE id = ?", (today, test["id"]))  # the day it was filled
    return True


def with_dates(text):
    """The seed files' days, counted from today: "inDays(3)" as "2026-03-05", and "inDays(-1)T08:10:00" as "2026-03-01T08:10:00"."""
    return DAYS.sub(lambda found: f'"{date.today() + timedelta(days=int(found[1]))}{found[2] or ""}"', text)


def _write(database, name):
    account_id = database.execute("SELECT id FROM accounts WHERE email = ?", (name,)).fetchone()["id"]
    for collection, rows in read_seed(f"mock-{name}").items():
        for record_id, record in rows.items():
            data = with_dates(to_text(record))
            database.execute(
                "INSERT INTO account_records (account_id, collection, record_id, data) VALUES (?, ?, ?, ?) "
                "ON CONFLICT (account_id, collection, record_id) DO UPDATE SET data = excluded.data",
                (account_id, collection, record_id, data),
            )
