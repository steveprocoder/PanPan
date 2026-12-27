"""Helper, not on class diagram · the Flask app: serves the frontend and puts the API together (accounts.py, passwords.py, records.py, public_recipes.py, recipe_import.py)."""

from __future__ import annotations

from pathlib import Path

from flask import Flask, Response, jsonify, redirect, request, send_from_directory
from werkzeug.exceptions import HTTPException

from .accounts import accounts, make_limits
from .database import close_database, get_database, init_database
from .gemini import ai_settings
from .mail import mail_settings
from .mock_accounts import add_mock_accounts
from .passwords import passwords
from .preview_commit import preview_commit, with_commit
from .public_recipes import public_recipes
from .recipe_import import make_import_limits, recipe_import
from .records import records

PROJECT_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIRECTORIES = {"core", "design-system", "features", "shared"}
FRONTEND_EXTENSIONS = {".css", ".html", ".ico", ".jpg", ".js", ".png", ".svg", ".webmanifest", ".webp"}
# index.html says which data the app uses (core/data/config.js). Served from here, that is the database
DEMO_MARK = '<meta name="panpan-data" content="hardcoded">'
DATABASE_MARK = '<meta name="panpan-data" content="database">'


def create_app(test_config=None):
    app = Flask(
        __name__,
        instance_path=str(PROJECT_ROOT / "instance"),
        instance_relative_config=True,
    )
    app.config.from_mapping(
        DATABASE=str(Path(app.instance_path) / "panpan.sqlite3"),
        MAIL=mail_settings(),
        AI=ai_settings(),  # reads the recipes behind links; None without a key
        SITE_DOMAIN="panpanapp.co.uk",  # reset links are emailed only for this domain and its previews
        PREVIEW_COMMIT=preview_commit(PROJECT_ROOT),  # shown in the corner of a branch's preview; None on the main site
        MAX_CONTENT_LENGTH=64 * 1024,
        MOCK_ACCOUNTS=True,  # mock_accounts.py; most tests go without
        PASSWORD_METHOD="scrypt",  # slow on purpose, so a stolen database is hard to crack; the tests use a quick one
    )
    if test_config:
        app.config.update(test_config)
    app.json.sort_keys = False  # records come back exactly as they were saved
    app.extensions["panpan-limits"] = make_limits()
    app.extensions["panpan-import-limits"] = make_import_limits()

    app.teardown_appcontext(close_database)
    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    with app.app_context():
        init_database()
        if app.config["MOCK_ACCOUNTS"]:
            add_mock_accounts()

    app.register_blueprint(accounts)
    app.register_blueprint(passwords)
    app.register_blueprint(records)
    app.register_blueprint(public_recipes)
    app.register_blueprint(recipe_import)

    @app.before_request
    def guard():
        # Passwords never travel unencrypted. Cloudflare says how the visitor came; on a LAN there is no such header
        if '"http"' in request.headers.get("CF-Visitor", ""):
            return redirect(request.url.replace("http://", "https://", 1), code=308)
        # A form on another site can't send JSON, so it can't act as someone who is logged in here
        if request.method == "POST" and not request.is_json:
            return jsonify(error="Send JSON"), 415
        return None

    @app.after_request
    def never_cache_the_api(response):
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.errorhandler(HTTPException)
    def api_errors_are_json(error):
        return (jsonify(error=error.name), error.code) if request.path.startswith("/api/") else error

    @app.get("/")
    def index():
        page = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        page = with_commit(page.replace(DEMO_MARK, DATABASE_MARK), app.config["PREVIEW_COMMIT"])
        return Response(page, mimetype="text/html", headers={"Cache-Control": "no-cache"})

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

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
