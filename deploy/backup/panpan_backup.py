#!/usr/bin/env python3
"""Helper, not on class diagram · backs up the main site's database on the Raspberry Pi, and puts a backup back.

  panpan_backup.py backup            one backup, then remove the old ones (panpan-backup.timer, every night)
  panpan_backup.py list              the backups there are
  panpan_backup.py restore <file>    put one back (needs root)

setup.sh installs it, with the short command panpan-backup.
"""

from __future__ import annotations

import gzip
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
from contextlib import closing
from datetime import datetime, timedelta
from pathlib import Path

DATABASE = Path("/srv/panpan/previews/branches/main/instance/panpan.sqlite3")
FOLDER = Path("/var/backups/panpan")
NAME = re.compile(r"panpan-(\d{4}-\d{2}-\d{2}-\d{6})\.sqlite3\.gz")
STAMP = "%Y-%m-%d-%H%M%S"
KEEP_ALL_DAYS, KEEP_DAILY, KEEP_WEEKLY = 3, 14, 8
# Not worth keeping, and safer left out: after a restore everyone logs in again
LEFT_OUT = ("sessions", "password_resets")


def back_up(database=DATABASE, folder=FOLDER, now=None):
    """Makes one checked, compressed copy and returns its path. Nothing half-made ever has a backup's name."""
    now = now or datetime.now()
    os.umask(0o077)  # it holds people's emails and password hashes
    target = folder / f"panpan-{now.strftime(STAMP)}.sqlite3.gz"
    with tempfile.TemporaryDirectory(dir=folder, prefix=".making-") as work:
        copy, packed = Path(work) / "copy.sqlite3", Path(work) / "copy.gz"
        # SQLite's own backup: a whole copy even while the site is writing, which copying the file is not
        with closing(sqlite3.connect(f"{database.as_uri()}?mode=ro", uri=True)) as live, closing(sqlite3.connect(copy)) as new:
            live.backup(new)
            tables = {name for (name,) in new.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
            with new:
                for table in tables.intersection(LEFT_OUT):
                    new.execute(f"DELETE FROM {table}")
            new.execute("VACUUM")  # deleted rows would otherwise still be in the file
        check(copy)
        with copy.open("rb") as source, gzip.open(packed, "wb") as out:
            shutil.copyfileobj(source, out)
        with packed.open("rb+") as written:
            os.fsync(written.fileno())
        packed.replace(target)
    return target


def check(path):
    """Raises unless this is a healthy PanPan database. Returns how many accounts it has."""
    with closing(sqlite3.connect(f"{path.as_uri()}?mode=ro", uri=True)) as database:
        answer = database.execute("PRAGMA integrity_check").fetchone()[0]
        if answer != "ok":
            raise RuntimeError(f"the database is damaged: {answer}")
        return database.execute("SELECT COUNT(*) FROM accounts").fetchone()[0]


def backups(folder=FOLDER):
    """[(when, path)], newest first."""
    found = [(datetime.strptime(match[1], STAMP), path) for path in folder.iterdir() if (match := NAME.fullmatch(path.name))]
    return sorted(found, reverse=True)


def prune(folder=FOLDER, now=None):
    """Keeps everything from the last 3 days, then the newest of each of the last 14 days and 8 weeks that have one."""
    now = now or datetime.now()
    days, weeks, removed = set(), set(), []
    for when, path in backups(folder):
        day, week = when.date(), when.isocalendar()[:2]
        keep = when > now - timedelta(days=KEEP_ALL_DAYS)
        if day not in days and len(days) < KEEP_DAILY:
            days.add(day)
            keep = True
        if week not in weeks and len(weeks) < KEEP_WEEKLY:
            weeks.add(week)
            keep = True
        if not keep:
            path.unlink()
            removed.append(path.name)
    return removed


def show(folder=FOLDER):
    found = backups(folder)
    for when, path in found:
        print(f"{path.name}   {path.stat().st_size / 1024:8.0f} KB")
    if not found:
        print("There are no backups yet.")
    elif datetime.now() - found[0][0] > timedelta(days=2):
        print("WARNING: the newest is more than 2 days old. See: journalctl -u panpan-backup")


# ---- putting one back ----

# Runs as the site's own user: root never writes in a folder that the branches' code can change.
# What was there is set aside, not deleted.
PUT_BACK = """
set -eu
umask 077
cat > "$1.restoring"
for old in "$1" "$1-journal" "$1-wal" "$1-shm"; do
  if [ -e "$old" ]; then mv "$old" "$old.before-$2"; fi
done
mv "$1.restoring" "$1"
"""


def put_back(packed, database=DATABASE, as_site=("runuser", "-u", "panpan", "--"), now=None):
    """Checks the backup, then swaps it in. Stop the site first. Returns how many accounts it has."""
    with tempfile.TemporaryDirectory() as work:
        copy = Path(work) / "copy.sqlite3"
        with gzip.open(packed, "rb") as source, copy.open("wb") as out:
            shutil.copyfileobj(source, out)
        accounts = check(copy)
        with copy.open("rb") as source:
            stamp = (now or datetime.now()).strftime(STAMP)
            subprocess.run([*as_site, "sh", "-c", PUT_BACK, "sh", str(database), stamp], stdin=source, check=True, cwd="/")
    return accounts


def restore(name):
    if os.geteuid() != 0:
        sys.exit("Use: panpan-backup restore <file>")
    if not NAME.fullmatch(name) or not (FOLDER / name).is_file():
        sys.exit(f"There is no backup called {name}. See: panpan-backup list")
    print(f"This puts the main site back to {name}.\nAnything saved since then goes, and everyone has to log in again.")
    if input("Type yes to go on: ").strip().lower() != "yes":
        sys.exit("Nothing was changed.")
    if services("is-active", "panpan-deploy.service", check=False).stdout.strip() in ("active", "activating"):
        sys.exit("A branch is being published right now. Try again in a few minutes. Nothing was changed.")
    services("stop", "panpan-deploy.timer")  # it could start the site half way through
    try:
        services("stop", "panpan-web@main.service")
        try:
            accounts = put_back(FOLDER / name)
        finally:
            services("start", "panpan-web@main.service")
    finally:
        services("start", "panpan-deploy.timer")
    time.sleep(3)
    running = services("is-active", "panpan-web@main.service", check=False).stdout.strip() == "active"
    print(f"Done: {accounts} accounts. The site is {'running' if running else 'NOT running: see panpan logs main'}.")
    print(f"The database from before is beside it, in {DATABASE.parent}, ending in .before-<time>.")


def services(*command, check=True):
    """systemctl for the site's user, whose services these are."""
    import pwd

    uid = pwd.getpwnam("panpan").pw_uid
    return subprocess.run(
        ["runuser", "-u", "panpan", "--", "env", f"XDG_RUNTIME_DIR=/run/user/{uid}", "systemctl", "--user", *command],
        check=check, capture_output=True, text=True, cwd="/",
    )


def main(arguments):
    if arguments == ["backup"]:
        made = back_up()
        print(f"Saved {made.name}")
        for name in prune():
            print(f"Removed {name}")
    elif arguments == ["list"]:
        show()
    elif len(arguments) == 2 and arguments[0] == "restore":
        restore(arguments[1])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
