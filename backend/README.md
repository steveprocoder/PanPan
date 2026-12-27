# Flask backend prototype

This is a small Flask + SQLite server for local and trusted-LAN school-project testing. It serves the existing PanPan frontend and exposes a minimal API. It does not replace the client-side screen router.

## Run locally

From the repository root, create and activate a virtual environment, then install `requirements.txt`:

- Windows PowerShell: `py -m venv .venv` then `.venv\Scripts\Activate.ps1`
- Raspberry Pi/Linux: `python3 -m venv .venv` then `source .venv/bin/activate`
- Install dependencies: `pip install -r requirements.txt`

Start the server from the repository root:

```text
python -m flask --app backend.app run --host 0.0.0.0 --port 5000
```

Open `http://127.0.0.1:5000` on the server itself. To test from a phone on the same Wi-Fi, open `http://<server-lan-ip>:5000`. The phone and server must be on the same network, and the network firewall must allow port 5000.

SQLite creates `instance/panpan.sqlite3` on first run. The file is local to the server and ignored by Git.

## API skeleton

- `GET /api/health` — backend/database status.
- `GET /api/recipes` — list persisted recipes.
- `POST /api/recipes` — create a recipe with `name`, `ingredients` (text array), `steps` (text array), and optional `description`.
- `POST /api/accounts` — create a basic account with `email`, `password` (at least 8 characters), and optional `display_name`. The password is stored as a Werkzeug hash and is never returned.

The recipe API is demo storage, and account creation is only a storage stub: there is no login, session, authorization, account recovery, or rate limiting. The PanPan UI still uses its existing in-memory `HardcodedDataSource`; wiring its `LocalRepository` to this API needs a separately agreed data-source adapter and data ownership design. Do not put real user data into this prototype or expose the development server to the public internet.

This HTTP setup is useful for LAN testing, but browsers generally require HTTPS for PWA installation outside localhost. Add HTTPS and production-grade authentication/serving before public deployment.
