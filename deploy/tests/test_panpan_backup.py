"""Helper, not on class diagram · tests for the database backups. Putting one back needs a Unix shell: run them on the Raspberry Pi."""

import gzip
import os
import shutil
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backup"))
import panpan_backup as backup

NOW = datetime(2026, 12, 27, 3, 30)


class BackupTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.addCleanup(os.umask, os.umask(0o077))
        self.home = Path(temporary.name).resolve()
        self.folder = self.home / "backups"
        self.folder.mkdir()
        self.database = self.home / "panpan.sqlite3"
        self.sql(
            self.database,
            "CREATE TABLE accounts (email); INSERT INTO accounts VALUES ('a@example.com');"
            "CREATE TABLE sessions (token_hash); INSERT INTO sessions VALUES ('secret-session');"
            "CREATE TABLE password_resets (token_hash); INSERT INTO password_resets VALUES ('secret-reset');",
        )

    def sql(self, path, script):
        with closing(sqlite3.connect(path)) as database:
            database.executescript(script)

    def emails(self, path):
        with closing(sqlite3.connect(path)) as database:
            return [email for (email,) in database.execute("SELECT email FROM accounts")]

    def test_a_backup_is_whole_and_has_no_logins(self):
        made = backup.back_up(self.database, self.folder, NOW)
        self.assertEqual([path.name for path in self.folder.iterdir()], ["panpan-2026-12-27-033000.sqlite3.gz"])
        contents = gzip.decompress(made.read_bytes())
        self.assertNotIn(b"secret-", contents)
        copy = self.home / "copy.sqlite3"
        copy.write_bytes(contents)
        self.assertEqual((backup.check(copy), self.emails(copy)), (1, ["a@example.com"]))
        self.assertIn(b"secret-session", self.database.read_bytes(), "the live one is untouched")

    def test_it_works_while_the_site_is_writing(self):
        with closing(sqlite3.connect(self.database)) as site:
            site.execute("INSERT INTO accounts VALUES ('half@example.com')")  # not saved yet
            made = backup.back_up(self.database, self.folder, NOW)
            site.rollback()
        self.assertNotIn(b"half@example.com", gzip.decompress(made.read_bytes()))

    def test_a_missing_or_damaged_database_makes_no_backup(self):
        with self.assertRaises(sqlite3.Error):
            backup.back_up(self.home / "nothing.sqlite3", self.folder, NOW)
        self.assertFalse((self.home / "nothing.sqlite3").exists())
        self.database.write_bytes(b"not a database" * 100)
        with self.assertRaises(sqlite3.Error):
            backup.back_up(self.database, self.folder, NOW)
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_old_ones_go_but_never_the_newest(self):
        for days in range(120):
            for hours in (0, 5):
                when = NOW - timedelta(days=days, hours=hours)
                (self.folder / f"panpan-{when.strftime(backup.STAMP)}.sqlite3.gz").touch()
        (self.folder / "notes.txt").touch()
        backup.prune(self.folder, NOW)
        kept = [when for when, _ in backup.backups(self.folder)]
        self.assertEqual(kept[0], NOW)
        self.assertLessEqual({(NOW - timedelta(days=days)).date() for days in range(14)}, {when.date() for when in kept})
        self.assertTrue(NOW - timedelta(weeks=9) < kept[-1] < NOW - timedelta(weeks=6))
        self.assertLess(len(kept), 30)
        self.assertTrue((self.folder / "notes.txt").exists())
        # A Pi that made none for a year still keeps what it has
        backup.prune(self.folder, NOW + timedelta(days=365))
        self.assertGreaterEqual(len(backup.backups(self.folder)), 14)

    @unittest.skipIf(os.name == "nt" or not shutil.which("sh"), "needs a Unix shell")
    def test_putting_one_back_sets_the_other_aside(self):
        made = backup.back_up(self.database, self.folder, NOW)
        self.sql(self.database, "UPDATE accounts SET email = 'later@example.com'")
        self.assertEqual(backup.put_back(made, self.database, as_site=(), now=NOW), 1)
        self.assertEqual(self.emails(self.database), ["a@example.com"])
        self.assertEqual(self.emails(self.home / "panpan.sqlite3.before-2026-12-27-033000"), ["later@example.com"])

    @unittest.skipIf(os.name == "nt" or not shutil.which("sh"), "needs a Unix shell")
    def test_a_broken_backup_changes_nothing(self):
        broken = self.folder / "panpan-2026-01-01-000000.sqlite3.gz"
        broken.write_bytes(gzip.compress(b"not a database" * 100))
        with self.assertRaises(sqlite3.Error):
            backup.put_back(broken, self.database, as_site=())
        self.assertEqual(self.emails(self.database), ["a@example.com"])


if __name__ == "__main__":
    unittest.main()
