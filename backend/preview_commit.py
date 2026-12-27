"""Helper, not on class diagram · which commit a branch's preview runs, for the corner of its page. Nothing on the main site or on your own computer."""

from __future__ import annotations

from markupsafe import escape

MAIN = "main"


def preview_commit(release):
    """"e5cba04 · Change the wording", or None.

    deploy/panpan_deploy.py unpacks each commit in branches/<branch>/releases/<commit>, with `git archive`, which fills in
    commit.txt (.gitattributes asks it to). Anywhere else there is no such folder, and the file still says $Format.
    """
    if release.parent.name != "releases" or release.parents[1].name == MAIN:
        return None
    try:
        text = (release / "backend/commit.txt").read_text(encoding="utf-8").strip()
    except (OSError, UnicodeDecodeError):
        text = ""
    return text if text and not text.startswith("$Format") else release.name[:7]


def with_commit(page, commit):
    """The page with the commit in its corner. The message is a person's own words, so it is escaped."""
    return page.replace("</body>", f'  <div class="pp-preview-commit">{escape(commit)}</div>\n</body>') if commit else page
