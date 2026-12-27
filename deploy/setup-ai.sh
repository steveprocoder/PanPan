#!/usr/bin/env bash
# Helper, not on class diagram · lets the sites on the Raspberry Pi read the recipes behind links with Google's Gemini. Safe to run again, for example with a new key.
#   sudo bash deploy/setup-ai.sh
# It asks for the Gemini API key. The key is kept only in /srv/panpan/ai.env on the Pi, never in Git.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }
HOME_DIR=/srv/panpan
PANPAN_UID="$(id -u panpan)" || { echo "Run setup-pi.sh first."; exit 1; }
as_panpan() { runuser -u panpan -- env HOME="$HOME_DIR" XDG_RUNTIME_DIR="/run/user/$PANPAN_UID" "$@"; }
cd /

echo "Paste your Gemini API key and press Enter (nothing shows while you paste):"
read -rs KEY
KEY="${KEY//[[:space:]]/}"
[[ "$KEY" =~ ^[A-Za-z0-9._-]{20,}$ ]] || { echo "That doesn't look like a Gemini key. Nothing was changed."; exit 1; }

echo "== 1/3 Asking Gemini a question"
# The key goes through the environment, not the command line, where other users could see it
if ! KEY="$KEY" python3 - <<'PYTHON'
import json, os, sys, urllib.error, urllib.request

body = json.dumps({"model": "gemini-3.5-flash-lite", "input": "Say hello in one word.", "store": False}).encode()
headers = {"Content-Type": "application/json", "x-goog-api-key": os.environ["KEY"], "Api-Revision": "2026-05-20"}
try:
    with urllib.request.urlopen(urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions", body, headers), timeout=40) as response:
        json.load(response)
except urllib.error.HTTPError as error:
    sys.exit(f"Google said no ({error.code}): {error.read(600).decode(errors='replace')}")
except Exception as error:
    sys.exit(f"Google couldn't be reached: {error}")
PYTHON
then
  echo "Nothing was changed. Check the key in Google AI Studio."
  exit 1
fi

echo "== 2/3 Saving the key"
SAVED="$(mktemp "$HOME_DIR/.ai.XXXXXX")"  # only its owner can read it
echo "GEMINI_API_KEY=$KEY" > "$SAVED"
chown panpan:panpan "$SAVED"
mv "$SAVED" "$HOME_DIR/ai.env"
# Beside the service, not in it, so running setup-pi.sh again keeps it. The - means the sites still start without the file
install -d -m 755 /etc/systemd/user/panpan-web@.service.d
printf '[Service]\nEnvironmentFile=-%%h/ai.env\n' > /etc/systemd/user/panpan-web@.service.d/ai.conf
chmod 644 /etc/systemd/user/panpan-web@.service.d/ai.conf

echo "== 3/3 Restarting the sites"
as_panpan systemctl --user daemon-reload
as_panpan systemctl --user try-restart 'panpan-web@*.service'
sleep 3
as_panpan python3 "$HOME_DIR/deploy/panpan_deploy.py" status
echo "== Done. Try it: Saved > Add a recipe > Website."
