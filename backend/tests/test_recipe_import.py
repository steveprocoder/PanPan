"""Helper, not on class diagram · tests for reading the recipe behind a link: pages, posts, what Gemini is asked, checking its answers, and the limits. Nothing here goes on the internet."""

import io
import json
import socket
import tempfile
import threading
import unittest
import urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from unittest import mock

from backend import gemini, recipe_draft, safe_fetch, social_posts
from backend.app import create_app
from backend.recipe_page import read_recipe_page

SETTINGS = {"key": "secret-key", "model": "test-model"}
WORDS = "Beat two eggs with a little milk and fry them in butter until they are set"
TIKTOK = "https://www.tiktok.com/@cook/video/1"
PAGE = """<html><head><title>Pancakes | Food</title><script type="application/ld+json">{"@graph": [{"@type": "WebPage"}, {"@type": ["Recipe"], "name": "Easy pancakes",
"recipeYield": ["4", "Serves 4"], "totalTime": "PT20M", "recipeIngredient": ["100g plain flour", "2 eggs &amp; milk"],
"recipeInstructions": [{"@type": "HowToSection", "name": "Batter", "itemListElement": [{"@type": "HowToStep", "text": "<p>Whisk it.</p>"}]}, {"@type": "HowToStep", "text": "Fry."}]}]}</script></head><body><p>Cookies!</p></body></html>"""
ITEMS = [
    {"itemId": "item-flour", "itemName": "flour", "measure": "g", "gramsPerUnit": 1, "familyId": "fam-flour"},
    {"itemId": "item-milk", "itemName": "milk", "measure": "ml", "gramsPerUnit": 1, "familyId": "fam-milk"},
    {"itemId": "item-eggs", "itemName": "eggs", "measure": "unit", "gramsPerUnit": 60, "familyId": "fam-eggs"},
]


FAMILIES = {"fam-flour": "Flour", "fam-milk": "Milk", "fam-eggs": "Eggs"}


def food(text, item_id=None, amount=None, unit="g", prep=None):
    """text is "2 tbsp|flour": the amount as written, and the name."""
    written, _, name = text.rpartition("|")
    return {"name": name, "written": written, "prep": prep, "itemId": item_id, "amount": amount, "unit": unit, "optional": False}


def step(text, uses=(), timer=None, video=None):
    return {"text": text, "uses": list(uses), "timerSeconds": timer, "videoSeconds": video}


def answer(foods=(), steps=(), **others):
    return {"title": "Pancakes", "serves": 4, "prepMinutes": None, "cookMinutes": 20, "cookware": ["cw-hob"], "foods": list(foods), "steps": list(steps), **others}


class PageTests(unittest.TestCase):
    def test_the_recipe_a_page_describes_for_search_engines(self):
        title, text = read_recipe_page(PAGE)
        self.assertEqual(title, "Easy pancakes")
        self.assertEqual(text.splitlines(), [
            "Recipe: Easy pancakes", "Serves or makes: 4, Serves 4", "Total time: PT20M", "Ingredients:", "- 100g plain flour", "- 2 eggs & milk", "Method:", "Batter:", "- Whisk it.", "- Fry."])

    def test_any_other_page_gives_its_words(self):
        words = "Boil the rice for ten minutes. " * 10
        title, text = read_recipe_page(f"<title>Rice</title><nav>Menu</nav><script>var x = 1</script><script type='application/ld+json'>{{broken</script><p>{words}</p><footer>Bye</footer>")
        self.assertEqual((title, "Menu" in text, "var x" in text, "Bye" in text, text.startswith("Boil the rice")), ("Rice", False, False, False, True))
        self.assertEqual(read_recipe_page("<p>Log in to go on</p>")[1], "")


class FetchTests(unittest.TestCase):
    def test_only_public_web_addresses_are_opened(self):
        for link in ("http://127.0.0.1/", "http://localhost/", "http://192.168.1.1/", "http://10.0.0.5/", "http://169.254.169.254/latest", "http://100.64.0.1/", "http://0.0.0.0/", "http://2130706433/",
                     "http://[::1]/", "https://8.8.8.8:8443/", "https://me:pw@8.8.8.8/", "file:///etc/passwd", "ftp://8.8.8.8/x", "https:///x"):
            with self.subTest(link), mock.patch("socket.create_connection", side_effect=AssertionError("it connected")), self.assertRaises(safe_fetch.FetchProblem):
                safe_fetch.fetch_page(link)

    def test_one_private_address_among_a_names_addresses_is_enough_to_refuse(self):
        found = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (address, 80)) for address in ("93.184.216.34", "192.168.1.1")]
        with mock.patch("socket.getaddrinfo", return_value=found), self.assertRaises(safe_fetch.FetchProblem):
            safe_fetch.public_address("sneaky.example", 80)

    def test_pages_and_redirects(self):
        served = []

        class Site(BaseHTTPRequestHandler):
            def do_GET(self):
                served.append(self.path)
                if self.path == "/away":
                    self.send_response(302)
                    self.send_header("Location", "http://192.168.1.1/admin")
                elif self.path == "/moved":
                    self.send_response(301)
                    self.send_header("Location", "/caf%C3%A9 1")
                else:
                    self.send_response(200)
                    self.send_header("Content-Type", "application/pdf" if self.path == "/file" else "text/html; charset=latin-1")
                self.end_headers()
                if not self.path.startswith(("/away", "/moved")):
                    self.wfile.write("crème".encode("latin-1"))

            def log_message(self, *args):
                pass

        site = HTTPServer(("127.0.0.1", 0), Site)
        self.addCleanup(site.server_close)
        self.addCleanup(site.shutdown)
        threading.Thread(target=site.serve_forever, daemon=True).start()
        real = socket.create_connection

        def connect(address, timeout):  # good.example is the site above; any other name is looked up as usual
            return real(("127.0.0.1", site.server_port) if address[0] == "good.example" else address, timeout)

        check = safe_fetch.public_address
        with mock.patch("socket.create_connection", connect), mock.patch.object(safe_fetch, "public_address", lambda host, port: host if host == "good.example" else check(host, port)):
            self.assertEqual(safe_fetch.fetch_page("http://good.example/moved"), "crème")
            for path in ("away", "file"):
                with self.assertRaises(safe_fetch.FetchProblem):
                    safe_fetch.fetch_page(f"http://good.example/{path}")
        self.assertEqual(served, ["/moved", "/caf%C3%A9%201", "/away", "/file"])


class PostTests(unittest.TestCase):
    def test_which_links_go_to_an_app(self):
        for link, app in ((TIKTOK, "tiktok"), ("https://vm.tiktok.com/x/", "tiktok"), ("https://youtu.be/x", "youtube"), ("https://nottiktok.com/x", None), ("https://tiktok.com.evil.example/", None), ("https://x.com/a", "twitter")):
            self.assertEqual(social_posts.app_of(link), app, link)

    def test_the_apps_are_the_ones_the_frontend_knows(self):
        script = (Path(__file__).parents[2] / "features/recipes/core/services/recipe-link.js").read_text(encoding="utf-8")
        for hosts in social_posts.APPS.values():
            for host in hosts:
                self.assertIn(f"'{host}'", script)

    def test_a_post_with_no_video_or_a_very_long_one(self):
        def post(**found):
            with mock.patch.object(social_posts, "_ask", return_value=found):
                return social_posts.read_post(TIKTOK)

        self.assertEqual(post(title="T", description="Words", duration=50, formats=[{"vcodec": "h264"}], webpage_url="https://a.example/")["hasVideo"], True)
        self.assertEqual(post(title="T")["caption"], "T")
        self.assertFalse(post(formats=[{"vcodec": "none"}])["hasVideo"])
        self.assertFalse(post(duration=3600, formats=[{"vcodec": "h264"}])["hasVideo"])


class GeminiTests(unittest.TestCase):
    def ask(self, *answers):
        """Asks, with Google giving these answers one after the other. Returns the answer and the requests."""
        sent = []

        def urlopen(request, timeout):
            sent.append(request)
            found = answers[len(sent) - 1]
            if isinstance(found, int):
                raise urllib.error.HTTPError(request.full_url, found, "no", {}, io.BytesIO(b"{}"))
            return io.BytesIO(json.dumps(found).encode())

        with mock.patch("urllib.request.urlopen", urlopen), mock.patch("time.sleep"):
            return gemini.ask(SETTINGS, "Do this", ["words"], {"type": "object"}), sent

    @staticmethod
    def says(text, status="completed"):
        return {"status": status, "steps": [{"type": "thought", "summary": []}, {"type": "model_output", "content": [{"type": "text", "text": text}]}]}

    def test_a_question_and_its_answer(self):
        data, (request,) = self.ask(self.says('{"a": 1}'))
        body = json.loads(request.data)
        self.assertEqual((data, body["model"], body["store"], body["input"]), ({"a": 1}, "test-model", False, [{"type": "text", "text": "words"}]))
        self.assertEqual(request.get_header("X-goog-api-key"), "secret-key")
        self.assertNotIn("secret-key", request.full_url + request.data.decode())

    def test_a_busy_moment_is_tried_again(self):
        self.assertEqual(self.ask(503, self.says("{}"))[0], {})

    def test_how_long_a_busy_google_is_tried(self):
        def pauses(**patience):
            clock, slept = [0], []

            def sleep(seconds):
                slept.append(seconds)
                clock[0] += seconds

            def urlopen(request, timeout):
                raise urllib.error.HTTPError(request.full_url, 503, "no", {}, io.BytesIO(b"{}"))

            with mock.patch("urllib.request.urlopen", urlopen), mock.patch("time.sleep", sleep), mock.patch("time.monotonic", lambda: clock[0]), self.assertRaises(gemini.AiProblem):
                gemini.ask(SETTINGS, "Do this", ["words"], {"type": "object"}, **patience)
            return slept

        self.assertEqual(pauses(), [2] * 5)  # reading a link
        self.assertEqual(pauses(patience=25), [2] * 5 + [5] * 3)  # making recipes up

    def test_answers_that_are_no_use(self):
        for found, full in ((429, True), (400, False), (self.says("{}", "incomplete"), False), (self.says("not json"), False), (self.says("[1]"), False), ({"steps": None}, False), ([], False)):
            with self.subTest(found), self.assertRaises(gemini.AiProblem) as problem:
                self.ask(found)
            self.assertEqual(problem.exception.full, full)

    def test_the_key_comes_from_the_environment(self):
        with mock.patch.dict("os.environ", {"GEMINI_API_KEY": " k ", "GEMINI_MODEL": ""}):
            self.assertEqual(gemini.ai_settings(), {"key": "k", "model": gemini.MODEL})
        with mock.patch.dict("os.environ", {"GEMINI_API_KEY": ""}):
            self.assertIsNone(gemini.ai_settings())


class DraftTests(unittest.TestCase):
    def amounts(self, *foods):
        found = recipe_draft.checked_recipe(answer(foods, [step("Mix.")]), ITEMS, FAMILIES)
        return [(part["itemId"], part["quantity"], part["unit"]) for part in found["ingredients"]]

    def test_amounts_are_checked(self):
        self.assertEqual(self.amounts(food("250 g|flour", "item-flour", 9)), [("item-flour", 250, "g")])  # what is written wins
        self.assertEqual(self.amounts(food("1.5 l|milk", "item-milk", 1.5, "ml")), [("item-milk", 1500, "ml")])
        self.assertEqual(self.amounts(food("1,000 g|flour", "item-flour", 1)), [("item-flour", 1000, "g")])
        self.assertEqual(self.amounts(food("2 tbsp|flour", "item-flour", 16)), [("item-flour", 16, "g")])
        self.assertEqual(self.amounts(food("2|eggs", "item-eggs", 2, "unit")), [("item-eggs", 2, "unit")])
        self.assertEqual(recipe_draft.checked_recipe(answer([food("2|eggs", "item-eggs", 2, "unit")]), ITEMS, FAMILIES)["ingredients"][0]["grams"], 120)
        self.assertEqual(self.amounts(food("some|flour", "item-flour", 100)), [("item-flour", None, None)])  # never guessed
        self.assertEqual(self.amounts(food("2|flour", "item-flour", 2, "unit")), [("item-flour", None, None)])
        for silly in (-1, 0, 1e9, "5", True, None, float("nan")):
            self.assertEqual(self.amounts(food("3|spoons flour", "item-flour", silly)), [("item-flour", None, None)], silly)

    def test_cutting_and_peeling_go_in_the_method(self):
        foods = [food("350 g|carrots", prep="Peel the carrots and slice them into thin batons"), food("2|eggs", "item-eggs", 2, "unit", prep="Beat the eggs.")]
        found = recipe_draft.checked_recipe(answer(foods, [step("Fry.", [0])]), ITEMS, FAMILIES)
        self.assertEqual([part["displayText"] for part in found["ingredients"]], ["350 g carrots", "eggs"])
        self.assertEqual([(part["instruction"], part["uses"]) for part in found["steps"]], [("Peel the carrots and slice them into thin batons. Beat the eggs.", [0, 1]), ("Fry.", [0])])
        self.assertEqual(recipe_draft.checked_recipe(answer(foods), ITEMS, FAMILIES)["steps"], [])  # half a recipe stays half

    def test_spoons_are_weighed_even_when_the_ai_forgets(self):
        for written, ml in (("½ tsp", 2.5), ("half a teaspoon", 2.5), ("1/2 tsp", 2.5), ("2 teaspoons", 10), ("2tsp", 10), ("a tablespoon", 15), ("1½ tbsp", 22.5), ("1 1/2 tbsp", 22.5), ("one and a half tsp", 7.5),
                            ("1-2 tsp", 5), ("1 to 2 tsp", 5), ("1 tbsp + 1 tsp", 20), ("2 tsp or 8 g", 10), ("2 heaped tsp", 10), ("some tsp", None), ("a few tsp", None), ("0 tsp", None), ("1/0 tsp", 5), ("2", None), ("", None)):
            self.assertEqual(recipe_draft._spoon_ml(written), ml, written)
        self.assertEqual(self.amounts(food("2 tbsp|flour")), [("item-flour", 15, "g")])
        self.assertEqual(self.amounts(food("2 tbsp|flour", None, 2, "unit")), [("item-flour", 15, "g")])
        self.assertEqual(self.amounts(food("2 tbsp|milk", None, 300, "ml")), [("item-milk", 30, "ml")])  # a sum that can't be right
        self.assertEqual(self.amounts(food("1 tbsp|eggs")), [("item-eggs", None, None)])  # counted food has no spoon weight

    def test_a_food_in_two_parts_of_the_dish_is_added_up(self):
        items = [{"itemId": f"item-{name.replace(' ', '-')}", "itemName": name, "measure": "g", "gramsPerUnit": 1, "familyId": f"fam-{name}"} for name in ("paprika", "chilli powder")]
        foods = [food("1 tsp|paprika", None, 2.5), food("½ tsp|chilli powder"), food("2 tsp|paprika", None, 8), food("½ tsp|chilli powder", None, 2)]
        found = recipe_draft.checked_recipe(answer(foods, [step("Season.", [0, 1]), step("Mix.", [2, 3])]), items, {row["familyId"]: row["itemName"] for row in items}, True)
        self.assertEqual([(part["displayText"], part["quantity"]) for part in found["ingredients"]], [("paprika", 10.5), ("chilli powder", 3.25)])
        self.assertEqual([part["uses"] for part in found["steps"]], [[0, 1], [0, 1]])

    def test_cutting_is_said_once_and_names_the_food(self):
        def steps(prep, *method, name="chicken breasts", video=False):
            found = recipe_draft.checked_recipe(answer([food(f"3|{name}", prep=prep)], method), ITEMS, FAMILIES, video)
            return [part["instruction"] for part in found["steps"]]

        cut = "Butterfly the chicken breasts and slice them in half."
        self.assertEqual(steps("Butterfly them, slice them in half", step(cut, [0])), [cut])
        self.assertEqual(steps("Butterfly the breasts", step(cut)), [cut])  # also when the AI forgets what a step uses
        self.assertEqual(steps("Butterfly them", step("Fry.", [0])), ["Chicken breasts: butterfly them.", "Fry."])
        self.assertEqual(steps("Peel and slice the carrots", step("Slice the carrots.", [0]), name="carrots"), ["Peel and slice the carrots.", "Slice the carrots."])
        self.assertEqual(steps("Slice the carrots", step("Slice the onion."), name="carrots"), ["Slice the carrots.", "Slice the onion."])
        self.assertEqual(steps("Leaving the leaves whole", step("Fry.", [0]), video=True), ["Fry."])

    def test_foods_are_found_by_name_even_when_the_ai_forgets(self):
        shared = json.loads((Path(__file__).parents[1] / "seed/shared.json").read_text(encoding="utf-8"))
        items, families = list(shared["foodItems"].values()), {key: row["familyName"] for key, row in shared["foodFamilies"].items()}
        names = recipe_draft._names(items, families)
        for name, item_id in (
            ("carrots", "carrot"), ("banana shallots", "shallot"), ("potatoes", "potato-mashing"), ("Maris Piper potatoes", "potato-mashing"), ("vegetable stock", "stock-vegetable"), ("double cream", "cream"),
            ("fresh parsley", "parsley"), ("flat-leaf parsley", "parsley"), ("Parmesan", "cheese-parmesan"), ("free-range eggs", "eggs"), ("large egg", "eggs"), ("olive oil", "oil"), ("red onion", "onion-red"),
            ("onions", "onion-brown"), ("pasta", "pasta-penne"), ("spaghetti", "pasta-spaghetti"), ("chicken breasts", "chicken-breast"), ("chicken stock", "stock-chicken"), ("tomatoes", "tomato-salad"),
            ("chopped tomatoes", "tomato-tinned"), ("tomato purée", "tomato-puree"), ("crème fraîche", "creme-fraiche"), ("garlic cloves", "garlic"), ("ground black pepper", "black-pepper"), ("red pepper", "pepper-red"),
            ("coconut milk", "coconut-milk"), ("onion powder", "onion-powder"), ("garlic granules", "garlic-powder"), ("ground white pepper", "white-pepper"), ("smoked paprika", "paprika"), ("red chilli flakes", "chilli-powder"), ("mature cheddar cheese", "cheese-cheddar"), ("pasta shells", "pasta-penne"), ("mustard powder", "mustard"), ("ground coriander", "ground-coriander"),
            ("freshly ground coriander powder", "ground-coriander"), ("fresh coriander", "coriander"), ("dried parsley", "dried-herbs"), ("burger buns", "burger-buns"), ("bread", "bread"), ("garlic salt", None), ("celery salt", None),
            ("whole chicken", "chicken-whole"), ("large whole chicken", "chicken-whole"), ("chicken", "chicken-breast"), ("whole milk", "milk"), ("whole", None), ("ground chilli", "chilli-powder"), ("red chilli", "chilli"), ("ground ginger", None),
            ("freshly ground pepper", "black-pepper"), ("pork and herb sausages", "sausages"), ("lemon juice", "lemon"), ("lime zest", "lime"), ("boiling water", "water"), ("mixed salad leaves", "lettuce"),
            ("oyster sauce", "oyster-sauce"), ("bean sprouts", "beansprouts"), ("fish sauce", "fish-sauce"), ("garam masala", "garam-masala"), ("sour cream", "soured-cream"), ("hot salsa", "salsa"), ("beef gravy granules", "gravy-granules"), ("gravy", None),
            ("sage and onion stuffing", "stuffing-mix"), ("hoisin sauce", "hoisin-sauce"), ("tikka masala paste", "curry-paste"), ("salted peanuts", "peanuts"), ("peanut butter", "peanut-butter"), ("sundried tomatoes", "sun-dried-tomatoes"), ("sun-dried tomatoes", "sun-dried-tomatoes"), ("milk", "milk"), ("mince", None), ("almond milk", None), ("red", None), ("stock cube holder", None), ("cream of tartar", None), ("bicarbonate of soda", None), ("", None),
        ):
            found = recipe_draft._named(name, names)
            self.assertEqual(found and found["itemId"], item_id and f"item-{item_id}", name)

    def test_a_food_the_app_does_not_know_stays_words(self):
        self.assertEqual(self.amounts(food("1 tsp|vanilla", "item-vanilla", 5), food("2|bay leaves")), [(None, None, None), (None, None, None)])

    def test_the_same_food_twice_becomes_one(self):
        foods = [food("2|eggs", "item-eggs", 2, "unit"), food("100 g|flour", "item-flour", 100), food("60 g|egg", "item-eggs", 60), food("flour for dusting", "item-flour")]
        found = recipe_draft.checked_recipe(answer(foods, [step("Mix.", [0, 3, 2, 9, -1, "1"])]), ITEMS, FAMILIES)
        self.assertEqual([(part["quantity"], part["unit"], part["grams"]) for part in found["ingredients"]], [(180, "g", 180), (100, "g", 100)])
        self.assertEqual(found["steps"][0]["uses"], [0, 1])

    def test_numbers_that_make_no_sense_are_unknown(self):
        found = recipe_draft.checked_recipe(answer([food("2|eggs", "item-eggs", 2, "unit")], [step("Fry. " * 200, timer=-5, video=3)], serves=500, cookMinutes=-1, cookware=["cw-hob", "cw-rocket"], title="Long " * 20), ITEMS, FAMILIES)
        self.assertEqual((found["baseServings"], found["cookingMinutes"], found["cookwareIds"], found["steps"][0]["timerSeconds"], found["steps"][0]["videoTimestampSeconds"]), (None, None, ["cw-hob"], None, None))
        self.assertLessEqual(len(found["title"]), 40)
        self.assertLessEqual(len(found["steps"][0]["instruction"]), 500)

    def test_an_answer_of_the_wrong_shape_never_breaks_it(self):
        for broken in ({}, answer("ab", "cd"), answer([None, 3, {}], [None, {"text": 3}], cookware=7, title=[])):
            self.assertIsNone(recipe_draft.checked_recipe(broken, ITEMS, FAMILIES))

    def test_every_cookware_id_is_the_apps(self):
        seeds = (Path(__file__).parents[2] / "features/inventory/kinds/cookware/data/cookwareItems.seed.js").read_text(encoding="utf-8")
        for cookware_id, name in recipe_draft.COOKWARE.items():
            self.assertIn(f"cookwareId: '{cookware_id}', cookwareName: '{name}'", seeds)


class ImportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        self.client = self.visitor(SETTINGS)

    def visitor(self, settings, log_in=True):
        self.app = create_app({"MOCK_ACCOUNTS": False, "TESTING": True, "DATABASE": str(Path(self.folder) / "test.sqlite3"), "PASSWORD_METHOD": "pbkdf2:sha256:1", "MAIL": None, "AI": settings})
        client = self.app.test_client()
        if log_in:
            client.post("/api/signup", json={"email": f"{id(client)}@example.com", "password": "school-demo-pass"})
        return client

    def test_only_for_accounts(self):
        client = self.visitor(SETTINGS, log_in=False)
        self.assertEqual([client.get("/api/import").status_code] + [client.post(f"/api/import/{path}", json={}).status_code for path in ("content", "evidence", "recipe")], [401] * 4)

    def test_without_a_key_it_says_so(self):
        self.assertTrue(self.client.get("/api/import").get_json()["available"])
        client = self.visitor(None)
        self.assertFalse(client.get("/api/import").get_json()["available"])
        self.assertEqual(client.post("/api/import/recipe", json={"caption": WORDS}).status_code, 503)

    def test_a_website(self):
        with mock.patch.object(safe_fetch, "fetch_page", return_value=PAGE):
            found = self.client.post("/api/import/content", json={"link": "https://food.example/pancakes"}).get_json()
        self.assertEqual((found["title"], found["hasVideo"], "100g plain flour" in found["caption"]), ("Easy pancakes", False, True))
        with mock.patch.object(gemini, "ask", return_value=answer([food("100 g|flour", "item-flour", 100)], [step("Whisk it.", [0])])) as ask:
            recipe = self.client.post("/api/import/recipe", json={"caption": found["caption"]}).get_json()
        self.assertEqual((recipe["title"], recipe["ingredients"][0]["itemId"], recipe["steps"][0]["uses"]), ("Pancakes", "item-flour", [0]))
        foods, words = ask.call_args.args[2]
        self.assertIn("item-flour | Flour, flour | g", foods)
        self.assertIn("item-eggs | Eggs, eggs | unit, 1 is 60 g", foods)
        self.assertIn("100g plain flour", words)

    def test_a_video(self):
        said = {"parts": [{"kind": "speech", "text": "Two eggs", "start": 3, "end": 5}, {"kind": "smell", "text": "x", "start": 0, "end": 0}]}
        with mock.patch.object(social_posts, "download_video", return_value=(b"film", "video/mp4")), mock.patch.object(gemini, "ask", return_value=said) as ask:
            evidence = self.client.post("/api/import/evidence", json={"link": TIKTOK}).get_json()
        self.assertEqual(evidence, [{"evidenceType": "speech", "text": "Two eggs", "startSeconds": 3, "endSeconds": 5}])
        self.assertEqual(ask.call_args.args[2][0], {"type": "video", "data": "ZmlsbQ==", "mime_type": "video/mp4"})
        with mock.patch.object(gemini, "ask", return_value=answer([food("2|eggs", "item-eggs", 2, "unit")], [step("Beat.", [0], video=3)])) as ask:
            recipe = self.client.post("/api/import/recipe", json={"caption": "", "evidence": evidence}).get_json()
        self.assertEqual(recipe["steps"][0]["videoTimestampSeconds"], 3)
        self.assertIn("[3] (said) Two eggs", ask.call_args.args[2][1])

    def test_a_caption_that_only_names_the_dish_is_not_asked_about(self):
        with mock.patch.object(gemini, "ask") as ask:
            self.assertEqual(self.client.post("/api/import/recipe", json={"caption": "One pot creamy tuna pasta #dinner"}).status_code, 422)
        ask.assert_not_called()

    def test_half_an_answer_about_a_video_is_asked_for_again(self):
        said = [{"evidenceType": "speech", "text": "Fry two eggs", "startSeconds": 0, "endSeconds": 1}]
        eggs, fry = food("2|eggs", "item-eggs", 2, "unit"), step("Fry.", [0])

        def read(*answers, body=None):
            with mock.patch.object(gemini, "ask", side_effect=answers) as ask:
                response = self.client.post("/api/import/recipe", json=body or {"caption": "", "evidence": said})
            found = response.get_json()
            return response.status_code, len(found.get("ingredients", [])), len(found.get("steps", [])), ask.call_count

        self.assertEqual(read(answer(), answer([eggs], [fry])), (200, 1, 1, 2))
        self.assertEqual(read(answer([eggs], [fry])), (200, 1, 1, 1))
        self.assertEqual(read(answer([], [fry]), answer()), (200, 0, 1, 2))
        self.assertEqual(read(answer([], [fry]), gemini.AiProblem("busy")), (200, 0, 1, 2))
        self.assertEqual(read(answer(), answer()), (422, 0, 0, 2))
        self.assertEqual(read(answer([eggs]), body={"caption": WORDS}), (200, 1, 0, 1))  # the app watches the video next

    def test_youtube_is_not_downloaded(self):
        post = {"title": "", "caption": "", "hasVideo": True, "seconds": 30, "link": "https://www.youtube.com/watch?v=x"}
        with mock.patch.object(social_posts, "read_post", return_value=post), mock.patch.object(gemini, "ask", return_value={"parts": []}) as ask:
            self.assertEqual(self.client.post("/api/import/evidence", json={"link": "https://youtu.be/x"}).get_json(), [])
        self.assertEqual(ask.call_args.args[2][0], {"type": "video", "uri": "https://www.youtube.com/watch?v=x"})

    def test_what_can_not_be_read(self):
        def post(path, body):
            response = self.client.post(f"/api/import/{path}", json=body)
            return response.status_code, response.get_json()["error"]

        for body in ({}, [], {"link": "file:///etc/passwd"}, {"link": 5}, {"link": "https://a.example/" + "x" * 3000}):
            self.assertEqual(post("content", body)[0], 400)
        self.assertEqual(post("content", {"link": "http://192.168.1.1/"}), (422, "PanPan couldn’t open that page"))
        with mock.patch.object(social_posts, "_ask", side_effect=social_posts.PostProblem("login needed")):
            self.assertEqual(post("content", {"link": TIKTOK}), (422, "PanPan couldn’t open that post"))
        self.assertEqual(post("evidence", {"link": "https://food.example/"})[0], 400)
        for body in ({}, [], {"caption": "  ", "evidence": "x"}):
            self.assertEqual(post("recipe", body)[0], 400)
        with mock.patch.object(gemini, "ask", return_value=answer()):
            self.assertEqual(post("recipe", {"caption": WORDS}), (422, "PanPan found no recipe there"))
        for problem, status in ((gemini.AiProblem("x"), 502), (gemini.AiProblem("x", full=True), 429)):
            with mock.patch.object(gemini, "ask", side_effect=problem):
                self.assertEqual(post("recipe", {"caption": WORDS})[0], status)

    def test_an_account_can_not_ask_without_end(self):
        with mock.patch.object(gemini, "ask", return_value=answer()) as ask:
            codes = [self.client.post("/api/import/recipe", json={"caption": WORDS}).status_code for _ in range(42)]
        self.assertEqual((codes[-3:], ask.call_count), ([422, 429, 429], 40))


if __name__ == "__main__":
    unittest.main()
