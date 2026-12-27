"""Helper, not on class diagram · forgotten passwords: emails a link that works once, and saves the new password."""

from __future__ import annotations

import secrets
from datetime import timedelta

from flask import Blueprint, current_app, jsonify, request
from werkzeug.security import generate_password_hash

from .accounts import hash_token, json_text, limits, now, password_problem, start_session, visitor, wait
from .database import get_database
from .mail import send_email

passwords = Blueprint("passwords", __name__, url_prefix="/api")

LINK_MINUTES = 30
OLD_LINK = "That link is old or already used. Ask for a new one"


@passwords.post("/forgot-password")
def forgot_password():
    email = json_text("email").strip().lower()
    if not email or len(email) > 254:
        return jsonify(error="Fill in your email"), 400
    site = _site()
    if site and not current_app.config["MAIL"]:
        return jsonify(error="PanPan can't send emails yet"), 503
    by_email, by_visitor = limits()["reset_email"], limits()["reset_visitor"]
    if by_email.too_many(email) or by_visitor.too_many(visitor()):
        return wait()
    by_email.add(email)
    by_visitor.add(visitor())

    database = get_database()
    account = database.execute("SELECT id, email FROM accounts WHERE email = ?", (email,)).fetchone()
    if account and "@" in account["email"]:  # the mock accounts have no email
        token = secrets.token_urlsafe(32)
        with database:
            database.execute("DELETE FROM password_resets WHERE expires_at <= ?", (now().isoformat(),))
            # Only a hash is kept, so a copy of the database can't be used to change a password
            database.execute(
                "INSERT INTO password_resets (token_hash, account_id, expires_at) VALUES (?, ?, ?)",
                (hash_token(token), account["id"], (now() + timedelta(minutes=LINK_MINUTES)).isoformat()),
            )
        # After the #, so the browser never sends the token on and no server log holds it
        if site:
            _send_link(account["email"], f"{site}/#reset={token}")
        else:
            print(f"\nPassword reset link for {account['email']}:\n{request.host_url}#reset={token}\n", flush=True)
    return jsonify(sent=True)  # the same answer without an account, so nobody can find out who has one


@passwords.post("/reset-password")
def reset_password():
    token, password = json_text("token"), json_text("password")
    problem = password_problem(password)
    if problem:
        return jsonify(error=problem), 400
    database = get_database()
    usable = (hash_token(token), now().isoformat())
    account = database.execute(
        "SELECT accounts.id, accounts.email FROM password_resets JOIN accounts ON accounts.id = password_resets.account_id "
        "WHERE token_hash = ? AND expires_at > ?",
        usable,
    ).fetchone()
    if not account:
        return jsonify(error=OLD_LINK), 400
    password_hash = generate_password_hash(password, method=current_app.config["PASSWORD_METHOD"])
    with database:
        # Removing it is what claims the link, so using it twice at the same moment works only once
        if not database.execute("DELETE FROM password_resets WHERE token_hash = ? AND expires_at > ?", usable).rowcount:
            return jsonify(error=OLD_LINK), 400
        database.execute("UPDATE accounts SET password_hash = ? WHERE id = ?", (password_hash, account["id"]))
        database.execute("DELETE FROM password_resets WHERE account_id = ?", (account["id"],))
        database.execute("DELETE FROM sessions WHERE account_id = ?", (account["id"],))  # logged out everywhere else
    return start_session(account["id"], account["email"])


def _site():
    """https://<this site> on our own domain, or None anywhere else, such as a PC running Flask. An address we don't own never goes in an email."""
    domain, host = current_app.config["SITE_DOMAIN"], request.host.lower()
    return f"https://{host}" if host == domain or host.endswith(f".{domain}") else None


def _send_link(email, link):
    send_email(
        email,
        "Reset your PanPan password",
        "Hello!\n\n"
        "Open this link to choose a new PanPan password:\n\n"
        f"{link}\n\n"
        f"It works once, for {LINK_MINUTES} minutes.\n\n"
        "Didn't ask for this? You can ignore this email. Your password stays the same.\n",
    )
