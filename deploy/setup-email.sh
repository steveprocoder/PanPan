#!/usr/bin/env bash
# Helper, not on class diagram · lets the sites on the Raspberry Pi send email through Resend. Safe to run again, for example with a new key.
#   sudo bash deploy/setup-email.sh
# It asks for the Resend API key. The key is kept only in /srv/panpan/email.env on the Pi, never in Git.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }
HOME_DIR=/srv/panpan
FROM='PanPan <noreply@panpanapp.co.uk>'
PANPAN_UID="$(id -u panpan)" || { echo "Run setup-pi.sh first."; exit 1; }
as_panpan() { runuser -u panpan -- env HOME="$HOME_DIR" XDG_RUNTIME_DIR="/run/user/$PANPAN_UID" "$@"; }
cd /

echo "Paste your Resend API key and press Enter (nothing shows while you paste):"
read -rs KEY
KEY="${KEY//[[:space:]]/}"
[[ "$KEY" =~ ^re_[A-Za-z0-9_-]+$ ]] || { echo "That isn't a Resend key: they start with re_. Nothing was changed."; exit 1; }
read -rp "Your own email address, to send a test to: " TEST_TO

echo "== 1/3 Sending the test"
# The key goes through the environment, not the command line, where other users could see it
if ! KEY="$KEY" FROM="$FROM" TEST_TO="$TEST_TO" python3 - <<'PYTHON'
import os, smtplib, ssl, sys
from email.message import EmailMessage

message = EmailMessage()
message["From"], message["To"], message["Subject"] = os.environ["FROM"], os.environ["TEST_TO"], "PanPan can send email"
message.set_content("It works! PanPan can now send password reset links.\n")
try:
    with smtplib.SMTP_SSL("smtp.resend.com", 465, context=ssl.create_default_context(), timeout=20) as server:
        server.login("resend", os.environ["KEY"])
        server.send_message(message)
except Exception as error:
    sys.exit(f"Resend said no: {error}")
PYTHON
then
  echo "Nothing was changed. Check the key, and that panpanapp.co.uk says Verified in Resend."
  exit 1
fi

echo "== 2/3 Saving the settings"
SAVED="$(mktemp "$HOME_DIR/.email.XXXXXX")"  # only its owner can read it
cat > "$SAVED" <<SETTINGS
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASSWORD=$KEY
MAIL_FROM="$FROM"
SETTINGS
chown panpan:panpan "$SAVED"
mv "$SAVED" "$HOME_DIR/email.env"
# Beside the service, not in it, so running setup-pi.sh again keeps it. The - means the sites still start without the file
install -d -m 755 /etc/systemd/user/panpan-web@.service.d
printf '[Service]\nEnvironmentFile=-%%h/email.env\n' > /etc/systemd/user/panpan-web@.service.d/email.conf
chmod 644 /etc/systemd/user/panpan-web@.service.d/email.conf

echo "== 3/3 Restarting the sites"
as_panpan systemctl --user daemon-reload
as_panpan systemctl --user try-restart 'panpan-web@*.service'
sleep 3
as_panpan python3 "$HOME_DIR/deploy/panpan_deploy.py" status
echo "== Done. Look for the test email, in spam too."
