"""Helper, not on class diagram · reads the recipe behind a link, in the three steps of the app's Check recipe screen: the page or caption, the video, and the recipe itself. It also makes recipes up from the food in a kitchen, under the same limits."""

from __future__ import annotations

import json
import threading
import time
from contextlib import contextmanager

from flask import Blueprint, current_app, jsonify, request

from . import gemini, meal_aim, recipe_draft, recipe_idea, safe_fetch, social_posts
from .accounts import Attempts, current_account, json_text
from .database import get_database, shared_list
from .recipe_page import MAX_TEXT, read_recipe_page

recipe_import = Blueprint("recipe_import", __name__, url_prefix="/api/import")

DAY = 24 * 60 * 60
MAX_LINK = 2000
MIN_WORDS = 12  # a caption with fewer only names the dish, so the AI isn't asked
SECOND_TRY = 30  # seconds: when the first answer took longer there is no time for another
AT_ONCE = 2  # reads at the same time, so they never take all of the site's threads


def make_import_limits():
    """Kept on the app like make_limits(). They keep the bill small: anyone can sign up, and the test account's password is public."""
    return {
        "person": Attempts(limit=40, seconds=DAY),  # questions to the AI. A website takes 1, a video up to 3
        "everyone": Attempts(limit=300, seconds=DAY),
        "links": Attempts(limit=60, seconds=60 * 60),  # pages and posts one account opens
        "room": threading.BoundedSemaphore(AT_ONCE),
    }


NO_RECIPE = "PanPan found no recipe there"
# What went wrong, in the words of the two things the AI is asked for: (words, status)
READING = {
    "key": ("PanPan can’t read links yet", 503), "day": ("PanPan has read enough for today. Try again tomorrow", 429), "busy": ("PanPan is busy reading. Try again in a minute", 503),
    "full": ("PanPan has read a lot just now. Try again in a while", 429), "failed": ("PanPan couldn’t read it just now. Try again", 502),
}
MAKING = {
    "key": ("PanPan can’t make recipes up yet", 503), "day": ("PanPan has made up enough for today. Try again tomorrow", 429), "busy": ("PanPan is busy. Try again in a minute", 503),
    "full": ("PanPan is busy. Try again in a minute", 503), "failed": ("PanPan couldn’t make one up just now", 502),
}
MAX_IDS = 200  # ids in one list the app sends


class ImportProblem(Exception):
    def __init__(self, words, status):
        super().__init__(words)
        self.words, self.status = words, status


@recipe_import.errorhandler(ImportProblem)
def say_what_went_wrong(problem):
    return jsonify(error=problem.words), problem.status


@recipe_import.before_request
def only_for_accounts():
    return None if current_account() else (jsonify(error="Log in first"), 401)


@recipe_import.get("")
def can_read():
    return jsonify(available=current_app.config["AI"] is not None)


@recipe_import.post("/content")
def content():
    """The words of a page, or a post's caption: { title, caption, hasVideo }."""
    link = _link()
    with _room():
        if not social_posts.app_of(link):
            try:
                title, text = read_recipe_page(safe_fetch.fetch_page(link))
            except safe_fetch.FetchProblem as problem:
                raise _unread("page", problem) from problem
            if not text:
                raise _unread("page", "no words")
            return jsonify(title=title[:200], caption=text, hasVideo=False)
        try:
            post = social_posts.read_post(link)
        except social_posts.PostProblem as problem:
            raise _unread("post", problem) from problem
    return jsonify(title=post["title"][:200], caption=post["caption"][:MAX_TEXT], hasVideo=post["hasVideo"])


@recipe_import.post("/evidence")
def evidence():
    """What a post's video says and shows: a list of VideoEvidence fields."""
    link = _link()
    app = social_posts.app_of(link)
    if not app:
        raise ImportProblem("There is no video there", 400)
    settings = _ai()
    with _room():
        try:
            if app == "youtube":  # Gemini opens public YouTube videos itself
                post = social_posts.read_post(link)
                if not post["hasVideo"]:
                    raise social_posts.PostProblem("no video, or too long")
                video = {"type": "video", "uri": post["link"]}
            else:
                video = gemini.video_part(*social_posts.download_video(link))
        except social_posts.PostProblem as problem:
            raise _unread("video", problem) from problem
        answer = _ask(settings, recipe_draft.WATCH, [video, "Write down this video."], recipe_draft.WATCH_SCHEMA)
    return jsonify(recipe_draft.checked_evidence(answer.get("parts"), MAX_TEXT))


@recipe_import.post("/recipe")
def recipe():
    """The recipe in a caption and a video's evidence, as fields the app fills Check recipe with."""
    caption = json_text("caption")[:MAX_TEXT].strip()
    body = request.get_json(silent=True)
    said = recipe_draft.checked_evidence(body.get("evidence") if isinstance(body, dict) else None, MAX_TEXT)
    if not caption and not said:
        raise ImportProblem("There’s nothing to read there", 400)
    if not said and len(caption.split()) < MIN_WORDS:
        raise ImportProblem(NO_RECIPE, 422)
    settings, started = _ai(), time.monotonic()
    items = shared_list("foodItems")
    families = {family["familyId"]: family["familyName"] for family in shared_list("foodFamilies")}
    with _room():
        def write(*more):
            words = [*recipe_draft.write_parts(caption, said, items, families), *more]
            return recipe_draft.checked_recipe(_ask(settings, recipe_draft.WRITE, words, recipe_draft.WRITE_SCHEMA, "medium"), items, families, from_video=bool(said))

        found = write()
        # Now and then the AI skips half of it. A caption may really be half a recipe: then the app goes on to the video
        if said and not _whole(found) and time.monotonic() - started < SECOND_TRY:
            try:
                second = write(recipe_draft.AGAIN)
            except ImportProblem:
                second = None  # what the first answer had still counts
            found = second if _whole(second) else found or second
    if not found:
        current_app.logger.warning("No recipe found in %s words of caption and %s lines of video", len(caption.split()), len(said))
        raise ImportProblem(NO_RECIPE, 422)
    return jsonify(found)


@recipe_import.post("/ideas")
def ideas():
    """Three recipes made up from the account's own food: { recipes }, each as /recipe gives it. The app only says what to use first, the cookware, the time, and what time it is on the phone."""
    family_ids, cookware_ids, max_minutes, now = _asked_for()
    items, families = shared_list("foodItems"), shared_list("foodFamilies")
    known, profile = {family["familyId"] for family in families}, (_own("userProfiles") or [{}])[0]
    owned = {row.get("cookwareId") for row in _own("cookwareItems") if row.get("owned") is True and isinstance(row.get("cookwareId"), str)}
    wishes = recipe_idea.Wishes(
        _own("foodBatches"), items, families, [i for i in family_ids if i in known], [i for i in cookware_ids if i in owned], max_minutes,
        profile.get("recipeRequests"), profile.get("recipeTurnedDown"), recipe_idea.liked(_own("recipes")),
        aim=meal_aim.meal_aim(now, profile, _own("macroGoals"), _own("mealLogEntries")), profiles=shared_list("nutritionProfiles"),
    )
    if not wishes.kitchen:
        raise ImportProblem("There’s no food to cook with yet", 422)
    started = time.monotonic()

    def ask(extra):
        try:
            settings = _ai(MAKING)  # a second try counts as a question too
            patience = gemini.PATIENCE if extra else recipe_idea.PATIENCE  # a second question starts late, so it has less time
            return _ask(settings, wishes.instructions(), [*wishes.parts(), *([extra] if extra else [])], wishes.schema(), "medium", MAKING, patience)
        except ImportProblem:
            if extra:
                return None  # what the first answer had still counts
            raise

    def log(problems):
        current_app.logger.warning("Made-up recipes were refused: %s", recipe_idea.for_the_log(problems))

    with _room(MAKING):
        good = recipe_idea.make_up(ask, wishes, lambda: time.monotonic() - started < SECOND_TRY, log)
    if not good:
        raise ImportProblem(*MAKING["failed"])
    return jsonify(recipes=good)


def _asked_for():
    body = request.get_json(silent=True)
    body = body if isinstance(body, dict) else {}
    lists, minutes = [body.get("familyIds"), body.get("cookwareIds")], body.get("maxMinutes")
    sent, now = body.get("localTime"), meal_aim.local_time(body.get("localTime"))  # the server's day can differ from the phone's. Without it there is no aim
    fine = all(isinstance(ids, list) and len(ids) <= MAX_IDS and all(isinstance(i, str) and len(i) <= 100 for i in ids) for ids in lists)
    if not fine or not (minutes is None or type(minutes) is int and 1 <= minutes <= recipe_draft.MAX_MINUTES) or (sent is not None and now is None):
        raise ImportProblem("PanPan can’t cook with that", 400)
    return *lists, minutes, now


def _own(collection):
    """The logged-in account's records, the oldest first. The app saves them, so they can hold anything."""
    rows = get_database().execute("SELECT data FROM account_records WHERE account_id = ? AND collection = ? ORDER BY seq", (current_account()["id"], collection))
    return [record for record in (json.loads(row["data"]) for row in rows) if isinstance(record, dict)]


def _whole(found):
    return bool(found and found["ingredients"] and found["steps"])


def _link():
    link = json_text("link")
    if not link.startswith(("https://", "http://")) or len(link) > MAX_LINK:
        raise ImportProblem("That link doesn’t look right", 400)
    links, account = _limits()["links"], current_account()["id"]
    if links.too_many(account):
        raise ImportProblem("That’s a lot of links. Try again in an hour", 429)
    links.add(account)
    return link


def _ai(words=READING):
    """The AI's settings, once it is sure that there is a key and that nobody asked too much today."""
    settings, tries, account = current_app.config["AI"], _limits(), current_account()["id"]
    if not settings:
        raise ImportProblem(*words["key"])
    if tries["person"].too_many(account) or tries["everyone"].too_many("all"):
        raise ImportProblem(*words["day"])
    tries["person"].add(account)
    tries["everyone"].add("all")
    return settings


def _ask(settings, instructions, parts, schema, thinking="low", words=READING, patience=gemini.PATIENCE):
    try:
        return gemini.ask(settings, instructions, parts, schema, thinking, patience)
    except gemini.AiProblem as problem:
        current_app.logger.warning("Gemini couldn't give a recipe: %s", problem)
        if problem.full:
            raise ImportProblem(*words["full"]) from problem
        raise ImportProblem(*words["failed"]) from problem


def _unread(what, problem):
    current_app.logger.warning("A %s couldn't be read: %s", what, problem)
    return ImportProblem(f"PanPan couldn’t open that {what}", 422)


@contextmanager
def _room(words=READING):
    room = _limits()["room"]
    if not room.acquire(timeout=10):
        raise ImportProblem(*words["busy"])
    try:
        yield
    finally:
        room.release()


def _limits():
    return current_app.extensions["panpan-import-limits"]
