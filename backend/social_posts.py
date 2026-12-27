"""Helper, not on class diagram · reads the caption of a video or post (TikTok, Instagram, YouTube ...) and downloads its video, with yt-dlp. The apps don't offer this, so it can stop working when they change: then update yt-dlp."""

from __future__ import annotations

import tempfile
import time
from pathlib import Path
from urllib.parse import urlsplit

# The hosts of core/services/recipe-link.js in features/recipes, and yt-dlp's name for each. Any other link is a web page
APPS = {
    "tiktok": ("tiktok.com",),
    "instagram": ("instagram.com", "instagr.am"),
    "youtube": ("youtube.com", "youtu.be"),
    "facebook": ("facebook.com", "fb.watch", "fb.com"),
    "pinterest": ("pinterest.com", "pinterest.co.uk", "pin.it"),
    "snapchat": ("snapchat.com",),
    "threads": ("threads.net", "threads.com"),
    "twitter": ("x.com", "twitter.com"),
    "reddit": ("reddit.com", "redd.it"),
}
MAX_VIDEO_SECONDS = 10 * 60
MAX_VIDEO_BYTES = 25_000_000
MAX_DOWNLOAD_SECONDS = 30
KINDS = {"mp4": "video/mp4", "webm": "video/webm", "mov": "video/quicktime"}


class PostProblem(Exception):
    """The post couldn't be read. Its message is for the log."""


def app_of(url):
    """Which app a link goes to, or None for a website."""
    host = urlsplit(url).hostname or ""
    return next((app for app, hosts in APPS.items() if any(host == known or host.endswith("." + known) for known in hosts)), None)


def read_post(url):
    """{ title, caption, hasVideo, seconds, link }. link is the post's full address."""
    found = _ask(url, download=False)
    seconds = found.get("duration") or 0
    return {
        "title": found.get("title") or "",
        "caption": found.get("description") or found.get("title") or "",
        "hasVideo": any(part.get("vcodec") != "none" for part in found.get("formats") or []) and seconds <= MAX_VIDEO_SECONDS,
        "seconds": seconds,
        "link": found.get("webpage_url") or url,
    }


def download_video(url):
    """(bytes, mime type) of a post's video. Nothing stays on the disk."""
    with tempfile.TemporaryDirectory(prefix="panpan-video-") as folder:
        _ask(url, download=True, folder=folder)
        files = [file for file in Path(folder).iterdir() if file.suffix[1:] in KINDS]
        if not files or files[0].stat().st_size > MAX_VIDEO_BYTES:
            raise PostProblem("no video, or too big")
        return files[0].read_bytes(), KINDS[files[0].suffix[1:]]


def _ask(url, download, folder=None):
    try:
        import yt_dlp  # here, so the rest of the app still runs where it isn't installed
    except ImportError as error:
        raise PostProblem("yt-dlp isn't installed: pip install -r requirements.txt") from error
    started = time.monotonic()

    def watch_the_clock(progress):
        if time.monotonic() - started > MAX_DOWNLOAD_SECONDS or (progress.get("downloaded_bytes") or 0) > MAX_VIDEO_BYTES:
            raise PostProblem("too slow or too big")

    options = {
        "quiet": True, "no_warnings": True, "noprogress": True, "noplaylist": True, "playlist_items": "1", "cachedir": False,
        "socket_timeout": 12, "retries": 1, "extractor_retries": 1, "fragment_retries": 1,
        # Only these apps. Without this yt-dlp would open any link, also ones on the home network
        "allowed_extractors": [rf"{app}.*" for app in APPS] + [r"vm\.tiktok"],
        # Sound and picture in one file, as joining them needs ffmpeg
        "format": "b[height<=?720][ext=mp4]/b[height<=?720]/b", "ignore_no_formats_error": not download,
        "max_filesize": MAX_VIDEO_BYTES, "progress_hooks": [watch_the_clock],
        "outtmpl": str(Path(folder or ".") / "video.%(ext)s"),
        "match_filter": lambda found, *, incomplete: "too long" if download and (found.get("duration") or 0) > MAX_VIDEO_SECONDS else None,
        "logger": _Silent(),
    }
    try:
        with yt_dlp.YoutubeDL(options) as reader:
            found = reader.extract_info(url, download=download)
    except Exception as error:  # yt-dlp's own, and whatever its readers trip over when an app changes
        raise PostProblem(f"{type(error).__name__}: {error}"[:300]) from error
    if found and found.get("entries") is not None:  # a post with several videos: the first
        found = {**found, **next((entry for entry in found["entries"] if entry), {}), "description": found.get("description")}
    if not found:
        raise PostProblem("nothing found")
    return found


class _Silent:
    """yt-dlp would print to the terminal."""

    def debug(self, message): pass
    def info(self, message): pass
    def warning(self, message): pass
    def error(self, message): pass
