"""Helper, not on class diagram · tests for the branch publisher.

The publishing tests start real servers, so they need Linux and gunicorn: run them on the Raspberry Pi.
"""

import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import panpan_deploy as deploy

GOOD_APP = '''
import sqlite3
from pathlib import Path
Path("instance").mkdir(exist_ok=True)
db = sqlite3.connect("instance/panpan.sqlite3")
db.execute("CREATE TABLE IF NOT EXISTS notes (text)")
db.commit()
def app(environ, start_response):
    start_response("200 OK", [("Content-Type", "text/plain")])
    return [b"VERSION"]
'''


class SlugTests(unittest.TestCase):
    def test_branch_names_become_web_addresses(self):
        self.assertEqual(deploy.slug_for("main"), "main")
        self.assertEqual(deploy.slug_for("implementlogins"), "implementlogins")
        self.assertEqual(deploy.slug_for("feature/OCR"), "feature-ocr")
        self.assertEqual(deploy.slug_for("fix/../../etc_passwd"), "fix-etc-passwd")

    def test_every_slug_is_a_valid_dns_name(self):
        for branch in ("x" * 200, "feature/" + "é" * 80, "日本", "-a-", "www", "MAIN", "a" * 62 + "/b"):
            self.assertRegex(deploy.slug_for(branch), r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$", branch)

    def test_no_branch_can_take_the_main_or_www_address(self):
        slugs = deploy.assign_slugs(["MAIN", "main", "www"])
        self.assertEqual(slugs["main"], "main")
        self.assertNotIn(slugs["MAIN"], {"main", "www"})
        self.assertNotIn(slugs["www"], {"main", "www"})

    def test_branches_that_would_share_an_address_get_different_ones(self):
        slugs = deploy.assign_slugs(["feature/ocr", "feature-ocr", "Feature/OCR"])
        self.assertEqual(len(set(slugs.values())), 3)


class FakeServices:
    """Runs the live servers as plain processes instead of through systemd."""

    def __init__(self, home, run_dir):
        self.home, self.run_dir, self.processes = home, run_dir, {}

    def restart(self, slug):
        self.stop(slug)
        current = self.home / "branches" / slug / "current"
        self.processes[slug] = subprocess.Popen(
            [str(current / ".venv/bin/gunicorn"), "--no-control-socket", "--bind", f"unix:{self.run_dir / slug}.sock", "backend.app:app"],
            cwd=current, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def stop(self, slug):
        process = self.processes.pop(slug, None)
        if process:
            process.terminate()
            process.wait()

    def is_running(self, slug):
        return slug in self.processes and self.processes[slug].poll() is None


@unittest.skipUnless(sys.platform == "linux", "publishing needs Linux")
class PublishingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.shared = tempfile.TemporaryDirectory()  # one Python environment for every test: installing is slow

    @classmethod
    def tearDownClass(cls):
        cls.shared.cleanup()

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        self.repo, self.home = root / "repo", root / "home"
        self.repo.mkdir()
        self.git("init", "-q", "-b", "main")
        self.commit("main", GOOD_APP.replace("VERSION", "main 1"))
        venvs = Path(self.shared.name) / "venvs"
        venvs.mkdir(exist_ok=True)
        self.home.mkdir()
        (self.home / "venvs").symlink_to(venvs)
        self.services = FakeServices(self.home, root / "run")
        self.deployer = deploy.Deployer(self.home, str(self.repo), root / "run", self.services)
        self.addCleanup(lambda: [self.services.stop(slug) for slug in list(self.services.processes)])
        self.root = root

    def git(self, *args):
        subprocess.run(["git", "-C", str(self.repo), "-c", "user.name=t", "-c", "user.email=t@example.com", *args], check=True, capture_output=True)

    def commit(self, branch, app):
        exists = subprocess.run(["git", "-C", str(self.repo), "rev-parse", "-q", "--verify", branch], capture_output=True).returncode == 0
        if branch != "main" or exists:
            self.git(*(["checkout", "-q", branch] if exists else ["checkout", "-q", "-b", branch, "main"]))
        (self.repo / "backend").mkdir(exist_ok=True)
        (self.repo / "backend/app.py").write_text(app)
        (self.repo / "requirements.txt").write_text("")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "change")

    def page(self, slug):
        return subprocess.run(["curl", "-s", "-m", "5", "--unix-socket", str(self.root / "run" / f"{slug}.sock"), "http://x/"],
                              capture_output=True, text=True).stdout

    def notes(self, slug):
        return self.home / "branches" / slug / "instance" / "panpan.sqlite3"

    def add_note(self, slug):
        database = sqlite3.connect(self.notes(slug))
        database.execute("INSERT INTO notes VALUES ('keep me')")
        database.commit()
        database.close()

    def count_notes(self, path):
        database = sqlite3.connect(path)
        try:
            return database.execute("SELECT count(*) FROM notes").fetchone()[0]
        finally:
            database.close()

    def test_a_branch_is_published_updated_and_removed_and_its_data_kept(self):
        self.commit("feature/One", GOOD_APP.replace("VERSION", "one 1"))
        self.assertTrue(self.deployer.update())
        self.assertEqual((self.page("main"), self.page("feature-one")), ("main 1", "one 1"))
        self.add_note("feature-one")

        self.commit("feature/One", GOOD_APP.replace("VERSION", "one 2"))
        self.assertTrue(self.deployer.update())
        self.assertEqual((self.page("main"), self.page("feature-one")), ("main 1", "one 2"))
        self.assertEqual(self.count_notes(self.notes("feature-one")), 1)
        self.assertEqual(self.count_notes(self.notes("main")), 0)

        self.git("checkout", "-q", "main")
        self.git("branch", "-D", "feature/One")
        self.assertTrue(self.deployer.update())
        self.assertFalse(self.services.is_running("feature-one"))
        self.assertFalse((self.home / "branches/feature-one").exists())
        [kept] = (self.home / "removed").iterdir()
        self.assertEqual(self.count_notes(kept / "panpan.sqlite3"), 1)
        self.assertEqual(self.page("main"), "main 1")

    def test_a_branch_without_the_backend_is_ignored(self):
        self.git("checkout", "-q", "-b", "old-frontend")
        self.git("rm", "-q", "-r", "backend")
        self.git("commit", "-q", "-m", "no backend")
        self.assertTrue(self.deployer.update())
        self.assertEqual(list(json.loads(self.deployer.state_file.read_text())), ["main"])

    def test_a_broken_commit_leaves_the_last_working_version_up(self):
        self.assertTrue(self.deployer.update())
        self.add_note("main")
        self.commit("main", "import sqlite3\nsqlite3.connect('instance/panpan.sqlite3').executescript('DROP TABLE notes')\nraise RuntimeError('broken')")
        self.commit("other", GOOD_APP.replace("VERSION", "other"))
        self.assertFalse(self.deployer.update())
        self.assertEqual((self.page("main"), self.page("other")), ("main 1", "other"))
        self.assertEqual(self.count_notes(self.notes("main")), 1)  # it only ever touched a copy
        self.assertIn("broken", json.loads(self.deployer.state_file.read_text())["main"]["error"])

    def test_nothing_is_removed_when_github_cannot_be_reached(self):
        self.commit("other", GOOD_APP.replace("VERSION", "other"))
        self.assertTrue(self.deployer.update())
        self.deployer.repo_url = str(self.root / "missing")
        with self.assertRaises(RuntimeError):
            self.deployer.update()
        self.assertEqual((self.page("main"), self.page("other")), ("main 1", "other"))

    def test_a_server_that_stopped_is_started_again(self):
        self.assertTrue(self.deployer.update())
        self.services.stop("main")
        self.assertTrue(self.deployer.update())
        self.assertTrue(deploy.wait_until_answers(self.root / "run/main.sock"))


if __name__ == "__main__":
    unittest.main()
