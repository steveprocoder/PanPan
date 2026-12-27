#!/usr/bin/env python3
"""Helper, not on class diagram · publishes every GitHub branch that has the Flask backend on the Raspberry Pi.

Run by panpan-deploy.timer. One pass:
  1. ask GitHub for its branches (if that fails, nothing is changed)
  2. ignore branches without backend/app.py
  3. for each new commit: unpack it, try it on a copy of its database, then switch to it
  4. take branches that are gone from GitHub offline (their database is kept in removed/)

  panpan_deploy.py            one pass
  panpan_deploy.py status     what is published, and what failed
"""

from __future__ import annotations

import hashlib
import http.client
import json
import os
import re
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path

MAIN = "main"
APP_FILE = "backend/app.py"  # a branch without this has no Flask backend, so it is not published
REQUIREMENTS = "requirements.txt"
RESERVED = {"www"}  # addresses that already mean something else
MAX_SLUG = 63  # the longest name DNS allows between two dots
MAX_TRIES = 3  # a commit that keeps failing is left alone until the branch changes
KEEP_RELEASES = 2


def slug_for(branch):
    """'feature/OCR' → 'feature-ocr': what a branch is called in a web address."""
    slug = re.sub(r"[^a-z0-9]+", "-", branch.lower()).strip("-")
    if not slug or len(slug) > MAX_SLUG or slug in RESERVED or (slug == MAIN and branch != MAIN):
        return _with_hash(slug, branch)
    return slug


def assign_slugs(branches):
    """{branch: slug}. If two branches would share an address, all but the first by name get a short code added."""
    slugs, taken = {}, set()
    for branch in sorted(branches, key=lambda name: (name != MAIN, name)):
        slug = slug_for(branch)
        if slug in taken:
            slug = _with_hash(slug, branch)
        slugs[branch] = slug
        taken.add(slug)
    return slugs


def _with_hash(slug, branch):
    code = hashlib.sha256(branch.encode()).hexdigest()[:6]
    return f"{slug[: MAX_SLUG - 7].strip('-') or 'branch'}-{code}"


class SystemdServices:
    """Starts and stops panpan-web@<slug>, in the systemd of the user this runs as."""

    def restart(self, slug):
        unit = f"panpan-web@{slug}.service"
        run("systemctl", "--user", "reset-failed", unit, check=False)
        run("systemctl", "--user", "enable", unit)
        run("systemctl", "--user", "restart", unit)

    def stop(self, slug):
        run("systemctl", "--user", "disable", "--now", f"panpan-web@{slug}.service")

    def is_running(self, slug):
        return run("systemctl", "--user", "is-active", f"panpan-web@{slug}.service", check=False).returncode == 0


class Deployer:
    def __init__(self, home, repo_url, run_dir, services=None):
        self.home = Path(home)
        self.repo_url = repo_url
        self.run_dir = Path(run_dir)
        self.services = services or SystemdServices()
        self.mirror = self.home / "repo.git"
        self.state_file = self.home / "state.json"
        for folder in ("branches", "venvs", "removed"):
            (self.home / folder).mkdir(parents=True, exist_ok=True)
        self.venvs = (self.home / "venvs").resolve()  # an environment's scripts hold its full path
        self.run_dir.mkdir(parents=True, exist_ok=True)

    # ---- one pass ----

    def update(self):
        """Returns True if every branch is as it should be."""
        self.fetch()  # raises if GitHub can't be reached: then nothing below runs
        remote = self.fetched_branches()
        state = self.load_state()
        wanted = {branch: sha for branch, sha in remote.items() if self.has_file(sha, APP_FILE)}
        slugs = assign_slugs(wanted)

        for slug in [slug for slug, entry in state.items() if slugs.get(entry["branch"]) != slug]:
            if slug == MAIN:
                log("main has no backend on GitHub: keeping the version that is live")
                continue
            self.remove(slug)
            del state[slug]
            self.save_state(state)

        ok = True
        for branch, sha in sorted(wanted.items(), key=lambda item: (item[0] != MAIN, item[0])):
            slug = slugs[branch]
            entry = state.setdefault(slug, {"branch": branch, "live": None, "tried": None, "tries": 0, "error": None})
            try:
                self.update_branch(slug, sha, entry)
            except Exception as error:  # one broken branch must not stop the others
                entry["error"] = str(error)[-1500:]
                log(f"{slug}: {sha[:12]} failed: {entry['error']}")
            ok = ok and entry["error"] is None
            self.save_state(state)
        self.prune_venvs()
        return ok

    def update_branch(self, slug, sha, entry):
        if entry["live"] == sha:
            entry.update(tried=sha, tries=0, error=None)
            if not self.services.is_running(slug):
                log(f"{slug}: was not running, starting it")
                self.services.restart(slug)
            return
        if entry["tried"] != sha:
            entry.update(tried=sha, tries=0)
        if entry["tries"] >= MAX_TRIES:
            return
        entry["tries"] += 1
        log(f"{slug}: publishing {sha[:12]}")
        release = self.build(slug, sha)
        self.try_out(slug, release)
        self.go_live(slug, release)
        entry.update(live=sha, tries=0, error=None)
        self.prune_releases(slug)
        log(f"{slug}: live")

    def remove(self, slug):
        """Takes a branch offline. Its database is moved to removed/, everything else can be built again."""
        self.services.stop(slug)
        folder = self.home / "branches" / slug
        data = folder / "instance"
        if data.is_dir() and any(data.iterdir()):
            data.rename(self.home / "removed" / f"{slug}-{time.strftime('%Y%m%d-%H%M%S')}")
        shutil.rmtree(folder, ignore_errors=True)
        (self.run_dir / f"{slug}.sock").unlink(missing_ok=True)
        log(f"{slug}: branch is gone, taken offline")

    # ---- git ----

    def fetched_branches(self):
        """{branch: commit}, from our own copy, so every commit listed is one we have."""
        lines = self.git("for-each-ref", "--format=%(objectname) %(refname)", "refs/heads").stdout.splitlines()
        branches = {ref.removeprefix("refs/heads/"): sha for sha, ref in (line.split(" ", 1) for line in lines)}
        if not branches:
            raise RuntimeError("GitHub listed no branches: changing nothing")
        return branches

    def fetch(self):
        if not self.mirror.exists():
            run("git", "init", "-q", "--bare", str(self.mirror))
        self.git("fetch", "-q", "--prune", self.repo_url, "+refs/heads/*:refs/heads/*", timeout=300)

    def has_file(self, sha, path):
        return self.git("cat-file", "-e", f"{sha}:{path}", check=False).returncode == 0

    def git(self, *args, **options):
        return run("git", "-C", str(self.mirror), *args, **options)

    # ---- a release: one commit of one branch, unpacked ----

    def build(self, slug, sha):
        release = self.home / "branches" / slug / "releases" / sha[:12]
        shutil.rmtree(release, ignore_errors=True)  # left over from a failed try
        release.mkdir(parents=True)
        archive = release.with_suffix(".tar")
        try:
            self.git("archive", "-o", str(archive), sha)
            run("tar", "-xf", str(archive), "-C", str(release))
        finally:
            archive.unlink(missing_ok=True)
        (release / ".venv").symlink_to(self.venv_for(release))
        return release

    def venv_for(self, release):
        """Branches with the same requirements.txt share one Python environment."""
        requirements = release / REQUIREMENTS
        wanted = requirements.read_bytes() if requirements.exists() else b""
        key = hashlib.sha256(wanted + sys.version.encode()).hexdigest()[:16]
        venv = self.venvs / key
        if not (venv / "ready").exists():
            log(f"installing Python packages ({key})")
            shutil.rmtree(venv, ignore_errors=True)
            run(sys.executable, "-m", "venv", str(venv))
            packages = ["-r", str(requirements)] if requirements.exists() else []
            run(str(venv / "bin/pip"), "install", "-q", "--disable-pip-version-check", "gunicorn", *packages, timeout=900)
            (venv / "ready").touch()
        return venv

    def try_out(self, slug, release):
        """Starts the release on a copy of the branch's database. Raises if it doesn't answer."""
        trial = release / "instance"
        trial.mkdir(exist_ok=True)
        live = self.home / "branches" / slug / "instance"
        for database in live.glob("*.sqlite3") if live.is_dir() else []:
            copy_database(database, trial / database.name)
        sock = self.run_dir / f"{slug}.try"
        with tempfile.TemporaryFile("w+") as output:
            process = subprocess.Popen(
                [str(release / ".venv/bin/gunicorn"), "--no-control-socket", "--bind", f"unix:{sock}", "backend.app:app"],
                cwd=release, stdout=output, stderr=subprocess.STDOUT,
            )
            try:
                if not wait_until_answers(sock, process):
                    output.seek(0)
                    raise RuntimeError("it did not start: " + output.read()[-1200:])
            finally:
                process.terminate()
                try:
                    process.wait(10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
                sock.unlink(missing_ok=True)
        shutil.rmtree(trial)

    def go_live(self, slug, release):
        folder = self.home / "branches" / slug
        (folder / "instance").mkdir(exist_ok=True)
        (release / "instance").symlink_to(folder / "instance")  # every release of a branch uses its one database
        current = folder / "current"
        previous = current.resolve() if current.exists() else None
        point(current, release)
        self.services.restart(slug)
        if wait_until_answers(self.run_dir / f"{slug}.sock"):
            return
        if previous:
            point(current, previous)
            self.services.restart(slug)
            raise RuntimeError("it stopped answering once live: put the version before it back")
        raise RuntimeError("it did not answer once live")

    # ---- housekeeping ----

    def prune_releases(self, slug):
        folder = self.home / "branches" / slug
        live = (folder / "current").resolve()
        others = [path for path in (folder / "releases").iterdir() if path != live]
        others.sort(key=lambda path: path.stat().st_mtime, reverse=True)
        for path in others[KEEP_RELEASES - 1:]:
            shutil.rmtree(path)

    def prune_venvs(self):
        used = {link.resolve() for link in self.home.glob("branches/*/releases/*/.venv")}
        for venv in self.venvs.iterdir():
            if venv not in used:
                shutil.rmtree(venv)

    def load_state(self):
        return json.loads(self.state_file.read_text()) if self.state_file.exists() else {}

    def save_state(self, state):
        temporary = self.state_file.with_suffix(".new")
        temporary.write_text(json.dumps(state, indent=2, sort_keys=True))
        temporary.replace(self.state_file)

    def status(self):
        for slug, entry in sorted(self.load_state().items()):
            running = "running" if self.services.is_running(slug) else "STOPPED"
            print(f"{slug:32} {running:8} {(entry['live'] or 'nothing yet')[:12]:12} {entry['branch']}")
            if entry["error"]:
                print(f"    {entry['tried'][:12]} failed: {entry['error']}")


# ---- small helpers ----

def run(*command, check=True, timeout=120):
    # Never wait for a password: a private or missing repository must fail, not hang
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    result = subprocess.run(command, capture_output=True, text=True, timeout=timeout, env=env)
    if check and result.returncode:
        raise RuntimeError(f"{' '.join(command[:4])}: {(result.stderr or result.stdout).strip()[-1000:]}")
    return result


def copy_database(source, target):
    """A safe copy, even while the live server is writing."""
    old, new = sqlite3.connect(source), sqlite3.connect(target)
    try:
        old.backup(new)
    finally:
        new.close()
        old.close()


def point(link, target):
    """Points a symlink somewhere else in one step, so it is never missing."""
    temporary = link.with_name(link.name + ".new")
    temporary.unlink(missing_ok=True)
    temporary.symlink_to(target)
    temporary.replace(link)


def wait_until_answers(sock, process=None, seconds=30):
    """True once the server on this socket answers its home page with anything but a server error."""
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if process and process.poll() is not None:
            return False
        connection = http.client.HTTPConnection("localhost", timeout=5)
        try:
            connection.sock = socket.socket(socket.AF_UNIX)
            connection.sock.settimeout(5)
            connection.sock.connect(str(sock))
            connection.request("GET", "/")
            if connection.getresponse().status < 500:
                return True
        except (OSError, http.client.HTTPException):
            pass
        finally:
            connection.close()
        time.sleep(0.3)
    return False


def log(message):
    print(message, flush=True)


def main(arguments):
    runtime = os.environ.get("XDG_RUNTIME_DIR") or f"/run/user/{os.getuid()}"
    deployer = Deployer(
        home=os.environ.get("PANPAN_HOME") or Path.home() / "previews",
        repo_url=os.environ.get("PANPAN_REPO", "https://github.com/steveprocoder/PanPan.git"),
        run_dir=Path(runtime) / "panpan",
    )
    if arguments == ["status"]:
        deployer.status()
        return 0
    if arguments:
        print(__doc__)
        return 2
    import fcntl  # Linux only, like everything that really deploys

    with open(deployer.home / "lock", "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            log("another pass is still running")
            return 0
        return 0 if deployer.update() else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
