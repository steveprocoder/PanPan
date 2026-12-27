#!/usr/bin/env bash
# Helper, not on class diagram · sets a Raspberry Pi up to publish every PanPan branch. Safe to run again.
#   sudo bash deploy/setup-pi.sh
# Everything runs as its own user, panpan, which has no password, no sudo and no access to other users' files.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
OLD_USER="${SUDO_USER:-pi}"
HOME_DIR=/srv/panpan
export DEBIAN_FRONTEND=noninteractive

echo "== 1/5 Installing Caddy, Git and Python tools"
apt-get update -q
apt-get install -y -q caddy git python3-venv curl
systemctl disable --now caddy  # the package's own server on port 80: PanPan runs its own, below

echo "== 2/5 Creating the panpan user"
id panpan >/dev/null 2>&1 || useradd --system --create-home --home-dir "$HOME_DIR" --shell /usr/sbin/nologin panpan
chmod 750 "$HOME_DIR"
loginctl enable-linger panpan  # its services start with the Pi
PANPAN_UID="$(id -u panpan)"
for _ in $(seq 20); do [ -S "/run/user/$PANPAN_UID/bus" ] && break; sleep 0.5; done
as_panpan() { runuser -u panpan -- env HOME="$HOME_DIR" XDG_RUNTIME_DIR="/run/user/$PANPAN_UID" "$@"; }
cd "$HOME_DIR"

echo "== 3/5 Installing the publisher"
# Installed from here, never from a branch: pushing a change to this folder doesn't change the Pi
install -d -m 755 "$HOME_DIR/deploy" /etc/systemd/user
install -m 644 "$HERE/panpan_deploy.py" "$HERE/Caddyfile" "$HOME_DIR/deploy/"
install -m 644 "$HERE"/systemd/panpan-* /etc/systemd/user/
for unit in "$HERE"/systemd/panpan-*; do
  sed -i '/^\[Unit\]$/a ConditionUser=panpan' "/etc/systemd/user/$(basename "$unit")"
done
cat > /usr/local/bin/panpan <<TOOL
#!/bin/sh
# panpan status | update | logs [branch address]
run() { sudo -u panpan env HOME=$HOME_DIR XDG_RUNTIME_DIR=/run/user/$PANPAN_UID "\$@"; }
cd /
case "\$1" in
  status) run python3 $HOME_DIR/deploy/panpan_deploy.py status ;;
  update) run systemctl --user start panpan-deploy; run python3 $HOME_DIR/deploy/panpan_deploy.py status ;;
  logs) if [ -n "\$2" ]; then unit="panpan-web@\$2.service"; else unit=panpan-deploy.service; fi
        sudo journalctl _SYSTEMD_USER_UNIT="\$unit" -n 60 --no-pager ;;
  *) echo "panpan status | update | logs [branch address]"; exit 2 ;;
esac
TOOL
chmod 755 /usr/local/bin/panpan
as_panpan systemctl --user daemon-reload

echo "== 4/5 Publishing the branches for the first time (a few minutes)"
as_panpan systemctl --user start panpan-deploy || echo "Some branches failed: see below"
as_panpan python3 "$HOME_DIR/deploy/panpan_deploy.py" status
as_panpan curl -fsS -m 10 -o /dev/null --unix-socket "/run/user/$PANPAN_UID/panpan/main.sock" http://localhost/ \
  || { echo "main did not start. The live site was not touched."; exit 1; }

echo "== 5/5 Switching the live site over"
OLD_UID="$(id -u "$OLD_USER")"
as_old() { runuser -u "$OLD_USER" -- env XDG_RUNTIME_DIR="/run/user/$OLD_UID" "$@"; }
as_old systemctl --user disable --now panpan 2>/dev/null || true  # the first, hand-made service on port 8000
as_panpan systemctl --user enable panpan-caddy panpan-deploy.timer
as_panpan systemctl --user restart panpan-caddy
sleep 2
if ! curl -fsS -m 10 -o /dev/null http://127.0.0.1:8000/; then
  echo "The new server did not answer: putting the old one back."
  as_panpan systemctl --user disable --now panpan-caddy || true
  as_old systemctl --user enable --now panpan || true
  exit 1
fi
as_panpan systemctl --user start panpan-deploy.timer
echo "== Done. main is on port 8000 and every preview on port 8080. Try: panpan status"
