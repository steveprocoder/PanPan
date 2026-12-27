"""Helper, not on class diagram · accounts: sign up, log in, log out, and which account a request belongs to."""

from __future__ import annotations

import hashlib
import re
import secrets
import sqlite3
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone

from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from .database import add_starter_records, get_database

accounts = Blueprint("accounts", __name__, url_prefix="/api")

SESSION_DAYS = 60
MIN_PASSWORD, MAX_PASSWORD = 8, 200
EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
# Checked when there is no such account, so a wrong email takes as long as a wrong password
NO_ACCOUNT_HASH = generate_password_hash(secrets.token_hex(16))


class Attempts:
    """Counts tries per key over a time window, in memory: the site runs as one process."""

    def __init__(self, limit, seconds):
        self.limit, self.seconds = limit, seconds
        self.times, self.lock = {}, threading.Lock()

    def too_many(self, key):
        with self.lock:
            return len(self._recent(key)) >= self.limit

    def add(self, key):
        with self.lock:
            if len(self.times) > 5000:
                self.times = {known: times for known in list(self.times) if (times := self._recent(known))}
            self.times[key] = [*self._recent(key), time.monotonic()]

    def _recent(self, key):
        start = time.monotonic() - self.seconds
        return [moment for moment in self.times.get(key, []) if moment > start]


def make_limits():
    """Kept on the app (app.extensions), so each app, and each test, counts for itself."""
    return {
        "wrong_password": Attempts(limit=10, seconds=15 * 60),  # one email from one address
        "wrong_anything": Attempts(limit=60, seconds=15 * 60),  # one address: a whole class may share it
        "signup": Attempts(limit=60, seconds=60 * 60),
        "reset_email": Attempts(limit=5, seconds=60 * 60),  # links to one email, so nobody's inbox can be flooded
        "reset_visitor": Attempts(limit=20, seconds=60 * 60),
    }


@accounts.post("/signup")
def sign_up():
    email, password, problem = _credentials()
    if problem:
        return jsonify(error=problem), 400
    if not EMAIL.fullmatch(email):
        return jsonify(error="That email doesn't look right"), 400
    problem = password_problem(password)
    if problem:
        return jsonify(error=problem), 400
    signups = limits()["signup"]
    if signups.too_many(visitor()):
        return wait()
    signups.add(visitor())

    account_id = str(uuid.uuid4())
    password_hash = generate_password_hash(password, method=current_app.config["PASSWORD_METHOD"])
    database = get_database()
    try:
        with database:
            database.execute(
                "INSERT INTO accounts (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (account_id, email, password_hash, now().isoformat()),
            )
            add_starter_records(database, account_id)
    except sqlite3.IntegrityError:
        return jsonify(error="There is already an account with that email"), 409
    return start_session(account_id, email), 201


@accounts.post("/login")
def log_in():
    email, password, problem = _credentials()
    if problem:
        return jsonify(error=problem), 400
    tries, address = limits(), visitor()
    if tries["wrong_password"].too_many((address, email)) or tries["wrong_anything"].too_many(address):
        return wait()

    database = get_database()
    account = database.execute("SELECT id, email, password_hash FROM accounts WHERE email = ?", (email,)).fetchone()
    right = check_password_hash(account["password_hash"] if account else NO_ACCOUNT_HASH, password[:MAX_PASSWORD])
    if not account or not right:
        tries["wrong_password"].add((address, email))
        tries["wrong_anything"].add(address)
        return jsonify(error="Wrong email or password"), 401
    with database:
        add_starter_records(database, account["id"])  # accounts made before kitchens were stored have none yet
    return start_session(account["id"], account["email"])


@accounts.post("/logout")
def log_out():
    token = request.cookies.get(_cookie_name(), "")
    with get_database() as database:
        database.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))
    response = jsonify(account=None)
    response.delete_cookie(_cookie_name(), secure=is_https(), httponly=True, samesite="Lax")
    return response


@accounts.get("/session")
def session():
    account = current_account()
    return jsonify(account={"email": account["email"]} if account else None)


def current_account():
    """The account this request is logged in to, or None."""
    if "account" not in g:
        token = request.cookies.get(_cookie_name())
        g.account = token and get_database().execute(
            "SELECT accounts.id, accounts.email FROM sessions JOIN accounts ON accounts.id = sessions.account_id "
            "WHERE token_hash = ? AND expires_at > ?",
            (hash_token(token), now().isoformat()),
        ).fetchone()
    return g.account or None


def is_https():
    """Did the visitor use https? Behind the Cloudflare tunnel the app itself is always called over http."""
    return request.is_secure or '"https"' in request.headers.get("CF-Visitor", "")


def start_session(account_id, email):
    token = secrets.token_urlsafe(32)
    started = now()
    with get_database() as database:
        database.execute("DELETE FROM sessions WHERE expires_at <= ?", (started.isoformat(),))
        # Only a hash is kept, so a copy of the database can't be used to log in
        database.execute(
            "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)",
            (hash_token(token), account_id, (started + timedelta(days=SESSION_DAYS)).isoformat()),
        )
    response = jsonify(account={"email": email})
    response.set_cookie(
        _cookie_name(), token, max_age=SESSION_DAYS * 24 * 60 * 60, secure=is_https(), httponly=True, samesite="Lax"
    )
    return response


def _cookie_name():
    # __Host- keeps one branch's site from setting a cookie for another branch's, or for the main site
    return "__Host-panpan" if is_https() else "panpan"


def _credentials():
    body = request.get_json(silent=True)
    email, password = (body.get("email"), body.get("password")) if isinstance(body, dict) else (None, None)
    if not isinstance(email, str) or not isinstance(password, str) or not email.strip() or not password:
        return None, None, "Fill in your email and password"
    if len(email) > 254:
        return None, None, "That email doesn't look right"
    return email.strip().lower(), password, None


def json_text(name):
    """A text field of the request's JSON, or "" when it isn't there."""
    body = request.get_json(silent=True)
    value = body.get(name) if isinstance(body, dict) else None
    return value if isinstance(value, str) else ""


def password_problem(password):
    """What is wrong with a new password, or None."""
    fits = MIN_PASSWORD <= len(password) <= MAX_PASSWORD
    return None if fits else f"Use a password of {MIN_PASSWORD} to {MAX_PASSWORD} characters"


def limits():
    return current_app.extensions["panpan-limits"]


def visitor():
    return request.headers.get("CF-Connecting-IP") or request.remote_addr or ""


def wait():
    return jsonify(error="Too many tries. Wait a few minutes"), 429


def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def now():
    return datetime.now(timezone.utc)
