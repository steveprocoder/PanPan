"""Helper, not on class diagram · Flask host and mock SQLite API for PanPan."""

from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, current_app, g, jsonify, request, send_from_directory
from werkzeug.security import generate_password_hash


PROJECT_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIRECTORIES = {"core", "design-system", "features", "shared"}
FRONTEND_EXTENSIONS = {".css", ".html", ".ico", ".jpg", ".js", ".png", ".svg", ".webp"}


def create_app(test_config=None):
    app = Flask(
        __name__,
        instance_path=str(PROJECT_ROOT / "instance"),
        instance_relative_config=True,
    )
    app.config.from_mapping(DATABASE=str(Path(app.instance_path) / "panpan.sqlite3"))
    if test_config:
        app.config.update(test_config)

    app.teardown_appcontext(_close_database)
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    with app.app_context():
        _init_database()

    @app.get("/")
    def index():
        return send_from_directory(PROJECT_ROOT, "index.html")

    @app.get("/<path:asset_path>")
    def frontend_asset(asset_path):
        parts = Path(asset_path).parts
        if (
            not parts
            or parts[0] not in FRONTEND_DIRECTORIES
            or Path(asset_path).suffix.lower() not in FRONTEND_EXTENSIONS
        ):
            return jsonify(error="Not found"), 404
        return send_from_directory(PROJECT_ROOT, asset_path)

    @app.get("/api/health")
    def health():
        get_database().execute("SELECT 1").fetchone()
        return jsonify(status="ok", database="sqlite")

    @app.get("/api/recipes")
    def list_recipes():
        rows = get_database().execute(
            "SELECT id, name, description, ingredients, steps, created_at "
            "FROM recipes ORDER BY created_at, id"
        ).fetchall()
        return jsonify([_recipe_json(row) for row in rows])

    @app.post("/api/recipes")
    def create_recipe():
        body = request.get_json(silent=True) or {}
        name = body.get("name")
        ingredients = body.get("ingredients", [])
        steps = body.get("steps", [])
        description = body.get("description", "")
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > 120:
            return jsonify(error="name is required (maximum 120 characters)"), 400
        if not isinstance(description, str):
            return jsonify(error="description must be text"), 400
        if not _string_list(ingredients) or not _string_list(steps):
            return jsonify(error="ingredients and steps must be lists of text"), 400

        recipe_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()
        database = get_database()
        database.execute(
            "INSERT INTO recipes (id, name, description, ingredients, steps, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (
                recipe_id,
                name.strip(),
                description.strip(),
                json.dumps([item.strip() for item in ingredients]),
                json.dumps([step.strip() for step in steps]),
                created_at,
            ),
        )
        database.commit()
        return jsonify(
            id=recipe_id,
            name=name.strip(),
            description=description.strip(),
            ingredients=[item.strip() for item in ingredients],
            steps=[step.strip() for step in steps],
            created_at=created_at,
        ), 201

    @app.post("/api/accounts")
    def create_account():
        body = request.get_json(silent=True) or {}
        email = body.get("email")
        password = body.get("password")
        display_name = body.get("display_name", "")
        if not isinstance(email, str) or "@" not in email or len(email) > 254:
            return jsonify(error="a valid email is required"), 400
        if not isinstance(password, str) or len(password) < 8:
            return jsonify(error="password must contain at least 8 characters"), 400
        if not isinstance(display_name, str) or len(display_name) > 80:
            return jsonify(error="display_name must be text (maximum 80 characters)"), 400

        account_id = str(uuid.uuid4())
        normalized_email = email.strip().lower()
        database = get_database()
        try:
            database.execute(
                "INSERT INTO accounts (id, email, password_hash, display_name, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    account_id,
                    normalized_email,
                    generate_password_hash(password),
                    display_name.strip(),
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            database.commit()
        except sqlite3.IntegrityError:
            database.rollback()
            return jsonify(error="an account with that email already exists"), 409

        return jsonify(id=account_id, email=normalized_email), 201

    return app


def get_database():
    if "database" not in g:
        database = sqlite3.connect(current_app.config["DATABASE"])
        database.row_factory = sqlite3.Row
        database.execute("PRAGMA foreign_keys = ON")
        g.database = database
    return g.database


def _close_database(_error=None):
    database = g.pop("database", None)
    if database is not None:
        database.close()


def _init_database():
    database = get_database()
    database.executescript(
        """
        CREATE TABLE IF NOT EXISTS recipes (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            ingredients TEXT NOT NULL,
            steps TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS accounts (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            display_name TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );
        """
    )
    database.commit()


def _recipe_json(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "description": row["description"],
        "ingredients": json.loads(row["ingredients"]),
        "steps": json.loads(row["steps"]),
        "created_at": row["created_at"],
    }


def _string_list(value):
    return isinstance(value, list) and all(
        isinstance(item, str) and item.strip() for item in value
    )


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
