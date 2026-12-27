#!/usr/bin/env bash
# Helper, not on class diagram · backs up the main site's database every night on the Raspberry Pi. Safe to run again.
#   sudo bash deploy/backup/setup.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo."; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
OWNER="${SUDO_USER:-pi}"
[ "$OWNER" != root ] || OWNER=pi
[ -d /srv/panpan ] || { echo "Run setup-pi.sh first."; exit 1; }

echo "== 1/3 Installing"
install -d -m 755 /usr/local/lib/panpan
install -m 644 "$HERE/panpan_backup.py" /usr/local/lib/panpan/
install -d -o "$OWNER" -g "$OWNER" -m 700 /var/backups/panpan
sed "s/@USER@/$OWNER/" "$HERE/panpan-backup.service" > /etc/systemd/system/panpan-backup.service
install -m 644 "$HERE/panpan-backup.timer" /etc/systemd/system/
cat > /usr/local/bin/panpan-backup <<'TOOL'
#!/bin/sh
# panpan-backup list | now | restore <file>
tool="python3 -I /usr/local/lib/panpan/panpan_backup.py"
case "$1" in
  list) $tool list ;;
  now) sudo systemctl start panpan-backup && $tool list ;;
  restore) sudo $tool restore "$2" ;;
  *) echo "panpan-backup list | now | restore <file>"; exit 2 ;;
esac
TOOL
chmod 755 /usr/local/bin/panpan-backup
systemctl daemon-reload

echo "== 2/3 Making the first backup"
systemctl start panpan-backup.service || { journalctl -u panpan-backup -n 15 --no-pager; echo "The backup failed, so it was not switched on."; exit 1; }

echo "== 3/3 Switching on the nightly backup"
systemctl enable --now panpan-backup.timer
panpan-backup list
systemctl list-timers panpan-backup.timer --no-pager
echo "== Done. Copy them off the Pi too: deploy/backup/fetch-backups.ps1 on your PC."
