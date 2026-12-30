"""Helper, not on class diagram · tests for "Make something up": the food that may be used, what Gemini is told, every check on its recipes, and the limits. Nothing here goes on the internet."""

import contextlib
import io
import json
import re
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock

from backend import gemini, recipe_idea, recipe_import, try_idea
from backend.app import create_app
from backend.database import read_seed

SETTINGS = {"key": "secret-key", "model": "test-model"}
SHARED = read_seed("shared")
ITEMS, FAMILIES = list(SHARED["foodItems"].values()), list(SHARED["foodFamilies"].values())
TODAY = date(2027, 3, 1)
OWNED = ["cw-oven", "cw-hob", "cw-frying-pan", "cw-saucepan"]


def batch(item_id, amount, days=5, today=TODAY):
    return {"batchId": f"b-{item_id}-{days}", "itemId": item_id, "amount": amount, "bestBeforeDate": days if days is None else str(today + timedelta(days=days))}


FOOD = [batch("item-eggs", 6, 12), batch("item-mushroom-chestnut", 250, 3), batch("item-carrot", 6, 12), batch("item-banana", 6, 2), batch("item-chicken-breast", 2, 4), batch("item-cheese-cheddar", 400, 25),
        batch("item-fish", 2, 90), batch("item-rice-basmati", 500, 400), batch("item-onion-red", 1, 2), batch("item-onion-brown", 3, 20), batch("item-beef-mince", 500, 2)]


def wishes(batches=FOOD, first=(), cookware=OWNED, minutes=None, requests=None, turned_down=None):
    return recipe_idea.Wishes(batches, ITEMS, FAMILIES, first, cookware, minutes, requests, turned_down, today=TODAY)


def step(text, *uses, timer=None):
    return {"text": text, "uses": list(uses), "timerSeconds": timer}


def dish(title, foods, *steps, **others):
    return {"title": title, "serves": 2, "prepMinutes": 5, "cookMinutes": 15, "cookware": ["cw-hob"], "foods": [{"itemId": item_id, "amount": amount} for item_id, amount in foods], "steps": list(steps), **others}


EGGS, MUSHROOMS = ("item-eggs", 4), ("item-mushroom-chestnut", 150)
FRY = [step("Slice the mushrooms.", 1), step("Fry the mushrooms and eggs in a frying pan until set.", 0, 1)]


def omelette(*more, foods=(EGGS, MUSHROOMS), title="Mushroom omelette", **others):
    return dish(title, foods, *FRY, *more, **others)


def down(title, family_ids, reason="mix", at="2027-02-01T10:00:00.000Z"):
    return {"title": title, "familyIds": family_ids, "minutes": 20, "reason": reason, "at": at}


def without_plate_check(case):
    """For tests of something else: their small dishes are rarely a full plate. PlateTests test that."""
    patch = mock.patch.dict(recipe_idea.PLATE_GRAMS, clear=True)
    patch.start()
    case.addCleanup(patch.stop)


class KitchenTests(unittest.TestCase):
    def test_only_food_that_can_be_cooked_with_now(self):
        prep = next(item["itemId"] for item in ITEMS if SHARED["foodFamilies"][item["familyId"]]["foodType"] == "Meal prep")
        found = recipe_idea.kitchen([
            batch("item-eggs", 6, 0), batch("item-eggs", 2, 9), batch("item-milk", 500, -1), batch("item-carrot", 0), batch("item-dragon", 3), batch(prep, 2), batch("item-banana", True),
            batch("item-apple", float("nan")), batch(["x"], 1), "x", batch("item-flour", 100, None),
        ], ITEMS, FAMILIES, TODAY)
        self.assertEqual({item_id: (food["amount"], food["days"]) for item_id, food in found.items()}, {"item-eggs": (8, 0), "item-flour": (100, None)})

    def test_odd_dates_and_amounts_never_raise(self):
        found = recipe_idea.kitchen([{"itemId": "item-eggs", "amount": 10 ** 400}, {"itemId": "item-milk", "amount": 1, "bestBeforeDate": "2027-02-01T00:00:00Z"}, {"itemId": "item-apple", "amount": 1, "bestBeforeDate": 5}], ITEMS, FAMILIES, TODAY)
        self.assertEqual(list(found), ["item-apple"])

    def test_names_are_as_in_the_app(self):
        found = recipe_idea.kitchen(FOOD, ITEMS, FAMILIES, TODAY)
        self.assertEqual((found["item-eggs"]["name"], found["item-mushroom-chestnut"]["name"]), ("Eggs", "Mushroom (chestnut)"))

    def test_gemini_is_told_names_as_people_say_them(self):
        sizes, names = recipe_idea._family_sizes(ITEMS), recipe_idea.food_names(ITEMS, FAMILIES)
        said = {item["itemId"]: recipe_idea.said_name(item, SHARED["foodFamilies"][item["familyId"]], sizes) for item in ITEMS}
        self.assertEqual([said[item_id] for item_id in ("item-pepper-green", "item-chicken-thighs", "item-chicken-diced", "item-cheese-feta", "item-mushroom-chestnut", "item-garlic")],
                         ["green pepper", "chicken thighs", "diced chicken", "feta", "chestnut mushroom", "garlic"])
        for item in ITEMS:  # the checks know every name Gemini is given, so using it is never a problem
            if sizes[item["familyId"]] > 1 and SHARED["foodFamilies"][item["familyId"]]["foodType"] != "Meal prep":
                with self.subTest(said[item["itemId"]]):
                    self.assertTrue(any(item["itemId"] in ids for _, ids in recipe_idea.foods_in(said[item["itemId"]], names)[0]))


class QuestionTests(unittest.TestCase):
    def test_the_two_parts(self):
        asked = wishes(first=["fam-eggs", "fam-salmon"], cookware=["cw-hob", "cw-made-up"], minutes=30, requests=["No mushrooms", "quick\nmeals", 5, "x" * 200],
                       turned_down=[down("Egg fried rice", ["fam-eggs", "fam-rice"], "long"), down("Plain eggs", ["fam-eggs"], None), "x", {"title": 4}])
        food, rest = asked.parts()
        self.assertTrue(food.startswith("KITCHEN (id | food | measure | how much there is | days left)\nitem-eggs | eggs | unit, 1 is 60 g | 6 | 12\n"))
        self.assertNotIn("mushroom", food)
        self.assertEqual(rest, "USE FIRST: item-eggs\nCOOKWARE: cw-hob = hob\nTIME: at most 30 minutes in all\nREQUESTS: \nNo mushrooms\nquick meals\n" + "x" * 80
                         + "\nTURNED DOWN: \nEgg fried rice | Eggs, Rice | 20 | too long\nPlain eggs | Eggs | 20 | no reason\nLIKED: none")
        self.assertEqual(wishes(cookware=[]).parts()[1], "USE FIRST: none\nCOOKWARE: none\nTIME: no limit\nREQUESTS: none\nTURNED DOWN: none\nLIKED: none")

    def test_the_style_examples_are_panpans_own(self):
        own = {one["instruction"] for recipe in SHARED["recipes"].values() for one in recipe["steps"]}
        examples = re.findall(r'"([A-Z][^"]+\.)"', recipe_idea.IDEAS.split("Sound like", 1)[1].split("For each recipe", 1)[0])
        self.assertEqual((len(examples), set(examples) - own), (5, set()))

    def test_the_schema_only_has_my_ids(self):
        recipe = wishes(cookware=["cw-hob"]).schema()["properties"]["recipes"]["items"]["properties"]
        self.assertEqual(set(recipe["foods"]["items"]["properties"]["itemId"]["enum"]), {row["itemId"] for row in FOOD})
        self.assertEqual(recipe["cookware"]["items"]["enum"], ["cw-hob"])
        self.assertNotIn("enum", wishes(cookware=[]).schema()["properties"]["recipes"]["items"]["properties"]["cookware"]["items"])

    def test_at_most_60_foods_with_what_to_use_first_in_front(self):
        plenty = [batch(item["itemId"], 5, 10 + number) for number, item in enumerate(ITEMS)]
        last = [item for item in ITEMS if SHARED["foodFamilies"][item["familyId"]]["foodType"] != "Meal prep"][-1]
        sent = wishes(plenty, first=[last["familyId"]]).sent()
        self.assertEqual((len(sent), last["itemId"] in sent[:5]), (60, True))

    def test_a_full_kitchen_still_sends_long_life_food(self):
        kind = {family["familyId"]: family["foodType"] for family in FAMILIES}
        fresh = [batch(item["itemId"], 5, 1 + number % 5) for number, item in enumerate(ITEMS)
                 if kind[item["familyId"]] in {"Fruit", "Drink", "Snack", "Veg"} and item["familyId"] not in {"fam-potato", "fam-sweet-potato"}]
        kept = [batch("item-pasta-penne", 500, 300), batch("item-pasta-fusilli", 500, 300), batch("item-rice-basmati", 500, 400), batch("item-chickpeas", 2, 700), batch("item-paprika", 40, None)]
        sent = wishes([*fresh, *kept], first=["fam-banana"]).sent()
        self.assertGreater(len(fresh), 60)
        self.assertEqual((len(sent), sent[0]), (60, "item-banana"))
        for item_id in ("item-pasta-penne", "item-rice-basmati", "item-chickpeas", "item-paprika"):
            self.assertIn(item_id, sent)

    def test_liked_are_the_newest_saved_ones_it_made_up(self):
        rows = [{"title": f"Dish {n}", "sourceType": "generated", "saved": True} for n in range(7)] + [{"title": "Mum's secret", "sourceType": "manual", "saved": True}, {"title": "Not kept", "sourceType": "generated", "saved": False}, 5]
        self.assertEqual(recipe_idea.liked(rows), ["Dish 6", "Dish 5", "Dish 4", "Dish 3", "Dish 2"])

    def test_the_log_says_nothing_about_the_person(self):
        said = recipe_idea.for_the_log(["Fish pie: REQUESTS says never fish and cheese together", "Pie: it was turned down before", "Eggs: it uses 20 of Eggs, and there is only 6", "Pie: the method uses basil, which is not in foods"])
        self.assertEqual(said, "against a request; turned down before; more than there is; the method uses basil, which is not in foods")


class CheckTests(unittest.TestCase):
    def check(self, answer, **asked):
        return recipe_idea.checked_idea(answer, wishes(**asked))

    def fine(self, answer, **asked):
        recipe, problems = self.check(answer, **asked)
        self.assertEqual(problems, [])
        return recipe

    def problem(self, words, answer, **asked):
        recipe, problems = self.check(answer, **asked)
        self.assertIsNone(recipe)
        self.assertTrue(any(words in problem for problem in problems), problems)

    def test_a_good_one(self):
        recipe = self.fine(omelette())
        self.assertEqual(recipe["cookwareIds"], ["cw-hob", "cw-frying-pan"])  # the pan was only in the method
        self.assertEqual(recipe["ingredients"][0], {"displayText": "Eggs", "itemId": "item-eggs", "familyId": "fam-eggs", "quantity": 4, "unit": "unit", "optional": False, "grams": 240})
        self.assertEqual((recipe["ingredients"][1]["displayText"], recipe["ingredients"][1]["grams"]), ("Mushroom (chestnut)", 150))
        self.assertEqual((recipe["title"], recipe["baseServings"], recipe["preparationMinutes"], recipe["cookingMinutes"]), ("Mushroom omelette", 2, 5, 15))
        self.assertEqual(recipe["steps"][1], {"instruction": FRY[1]["text"], "uses": [0, 1], "timerSeconds": None, "videoTimestampSeconds": None})

    def test_food_that_is_not_in_the_kitchen(self):
        for item_id in ("item-saffron", "item-salmon"):  # made up; and a real food that isn't there
            self.problem(f"{item_id} is not in KITCHEN", omelette(foods=(EGGS, MUSHROOMS, (item_id, 1))))
        self.problem("the method uses basil, which is not in foods", omelette(step("Scatter over the basil.")))
        self.problem("the method uses feta", omelette(step("Crumble over the feta.")))
        self.problem("the method uses coconut milk", omelette(step("Pour in the coconut milk.")))

    def test_words_that_are_not_an_extra_food(self):
        for text in ("Season with salt and pepper and a little oil.", "Simmer until the juices run clear.", "Add a splash of water.", "Wrap in foil, then squash flat on a tea towel."):
            with self.subTest(text):
                self.fine(omelette(step(text)))

    def test_cookware(self):
        self.problem("blender", omelette(step("Whizz the eggs in a blender.", 0)))
        self.problem("blender is not in COOKWARE", omelette(cookware=["cw-blender"]))
        self.fine(omelette(step("Whizz the eggs in a blender.", 0)), cookware=[*OWNED, "cw-blender"])

    def test_a_pan_needs_the_hob(self):
        self.assertEqual(self.fine(omelette(cookware=["cw-frying-pan"]))["cookwareIds"], ["cw-hob", "cw-frying-pan"])
        self.assertEqual(self.fine(omelette(cookware=[]), cookware=["cw-frying-pan"])["cookwareIds"], ["cw-frying-pan"])  # only what is owned

    def test_a_step_does_not_use_what_comes_later(self):
        """Both are real answers of Gemini's: the cheese was already in the step with the pepper."""
        food = {"batches": [*FOOD, batch("item-pepper-green", 1), batch("item-cheese-mozzarella", 1), batch("item-chicken-diced", 400)]}
        foods = [("item-chicken-diced", 300), ("item-cheese-mozzarella", 1), ("item-pepper-green", 1)]
        recipe = self.fine(dish("Cheesy chicken", foods, step("Slice the Pepper (green).", 2), step("Add the Chicken (diced) and cook for 8 minutes until golden brown.", 0),
                                step("Add the Pepper (green) to the frying pan and cook for 4 minutes until soft.", 1, 2), step("Tear the Cheese (mozzarella) over the chicken and pepper, cover, and melt.", 0, 1, 2)), **food)
        self.assertEqual([one["uses"] for one in recipe["steps"]], [[2], [0], [2], [0, 1, 2]])
        recipe = self.fine(dish("Cheesy chicken", foods, step("Fry the chicken until browned.", 0), step("Add the pepper and cook until soft.", 0, 1, 2), step("Grate the mozzarella.", 1), step("Sprinkle it over everything.", 0, 1, 2)), **food)
        self.assertEqual([one["uses"] for one in recipe["steps"]], [[0], [0, 2], [1], [0, 1, 2]])  # the chicken is still in the pan

    def test_a_step_that_may_mean_more_keeps_its_foods(self):
        for text in ("Fry the eggs with the vegetables.", "Fry it all gently."):
            with self.subTest(text):
                recipe = self.fine(dish("Eggs", [EGGS, ("item-carrot", 1)], step(text, 0, 1), step("Serve when the carrot is soft and the eggs are set.", 0, 1)))
                self.assertEqual(recipe["steps"][0]["uses"], [0, 1])

    def test_food_that_only_goes_in_later_was_not_cooked_before(self):
        self.problem("Chicken (breast) is never cooked", dish("Salad", [("item-chicken-breast", 1), ("item-onion-brown", 1)], step("Fry the brown onion.", 0, 1), step("Serve with the chicken breast.", 0)))

    def test_amounts(self):
        self.assertEqual(self.fine(omelette(foods=(("item-eggs", 8), MUSHROOMS)))["ingredients"][0]["quantity"], 6)
        self.problem("there is only 6", omelette(foods=(("item-eggs", 20), MUSHROOMS)))
        twice = omelette(foods=(("item-eggs", 2), MUSHROOMS, ("item-eggs", 1.5)))
        self.assertEqual([food["quantity"] for food in self.fine(twice)["ingredients"]], [3.5, 150])

    def test_every_food_is_used(self):
        self.problem("no step uses Carrot", omelette(foods=(EGGS, MUSHROOMS, ("item-carrot", 1))))
        named = omelette(step("Grate over the carrot."), foods=(EGGS, MUSHROOMS, ("item-carrot", 1)))
        self.assertEqual(self.fine(named)["steps"][2]["uses"], [2])  # the step names it, so it uses it

    def test_time_and_what_to_use_first(self):
        self.problem("it takes 20 minutes, and the limit is 15", omelette(), minutes=15)
        self.fine(omelette(), minutes=20)
        self.problem("USE FIRST", omelette(), first=["fam-banana"])
        self.fine(omelette(), first=["fam-banana", "fam-eggs"])
        self.problem("times", omelette(prepMinutes=0, cookMinutes=0))
        self.problem("serves", omelette(serves=0))

    def test_titles_are_in_sentence_case(self):
        for given, shown in (("Chicken and Pepper Pasta", "Chicken and pepper pasta"), ("mushroom omelette", "Mushroom omelette"), ("Pan-Fried Eggs", "Pan-fried eggs"),
                             ("Eggs with thai Rice", "Eggs with Thai rice"), ("BBQ Beans", "BBQ beans"), ("EGG FRIED RICE", "Egg fried rice"), ("Shepherd’s Pie", "Shepherd’s pie")):
            with self.subTest(given):
                self.assertEqual(self.fine({**omelette(), "title": given})["title"], shown)

    def test_no_step_takes_longer_than_the_cooking(self):
        """A real answer of Gemini's: 25 minutes of cooking, with wedges that bake for 35."""
        self.problem("a step takes 35 minutes, and cookMinutes is only 15", omelette(step("Bake the eggs for 35 minutes.", 0, timer=2100)))
        self.fine(omelette(step("Bake the eggs for 15 minutes.", 0, timer=900)))
        self.fine(omelette(step("Chill the eggs for 20 minutes.", 0, timer=1200)))  # waiting may be in prepMinutes
        self.problem("a step takes 30 minutes", omelette(step("Chill the eggs for 30 minutes.", 0, timer=1800)))

    def test_raw_food_is_cooked(self):
        chicken = [("item-chicken-breast", 2)]
        self.problem("never cooked", dish("Chicken", chicken, step("Slice the chicken breast and serve.", 0)))
        self.problem("never cooked", dish("Beaten eggs", [EGGS, ("item-onion-brown", 1)], step("Beat the eggs with the brown onion.", 0, 1)))
        recipe = self.fine(dish("Roast chicken", chicken, step("Roast the chicken at 200°C for 25 minutes", 0), step("Slice the chicken.", 0), step("Serve.")))
        self.assertEqual([recipe_idea.SAFE in s["instruction"] for s in recipe["steps"]], [False, False, True])  # at the end, where "before serving" belongs
        mince = self.fine(dish("Mince and rice", [("item-beef-mince", 400), ("item-rice-basmati", 150)], step("Brown the beef mince.", 0), step("Boil the rice.", 1)))
        self.assertEqual([one["instruction"] for one in mince["steps"]], ["Brown the beef mince.", f"Boil the rice. {recipe_idea.SAFE}"])
        self.assertNotIn(recipe_idea.SAFE, json.dumps(self.fine(omelette())))

    def test_a_long_step_keeps_the_advice_whole(self):
        recipe = self.fine(dish("Roast chicken", [("item-chicken-breast", 2)], step("Roast the chicken. " * 40, 0)))
        self.assertTrue(recipe["steps"][0]["instruction"].endswith(recipe_idea.SAFE))
        self.assertLessEqual(len(recipe["steps"][0]["instruction"]), 500)

    def test_requests(self):
        self.assertNotIn("item-mushroom-chestnut", wishes(requests=["No mushrooms"]).sent())
        self.problem("ruled out by REQUESTS", omelette(), requests=["No mushrooms"])
        self.problem("ruled out by REQUESTS", dish("Eggs", [EGGS], step("Fry the eggs with mushrooms.", 0)), requests=["No mushrooms"])
        salmon, cheddar = batch("item-salmon", 2), ("item-cheese-cheddar", 50)
        food = {"batches": [*FOOD, salmon], "requests": ["I don't like mixing fish and cheese"]}
        self.problem("never fish and cheese together", dish("Bake", [("item-salmon", 2), cheddar], step("Bake the salmon with the cheddar.", 0, 1)), **food)
        self.fine(dish("Salmon", [("item-salmon", 2)], step("Bake the salmon.", 0)), **food)
        self.fine(dish("Cheese omelette", [EGGS, cheddar], step("Fry the eggs with the cheddar.", 0, 1)), **food)

    def test_what_was_turned_down(self):
        self.problem("turned down before", omelette(title="Mushroom Omelettes"), turned_down=[down("Mushroom omelette", [], None)])
        mix = ["fam-fish", "fam-banana"]
        plate = dish("Fish curry", [("item-fish", 2), ("item-banana", 1), ("item-rice-basmati", 150)], step("Fry the fish and banana.", 0, 1), step("Boil the rice.", 2))
        once = [down("A", mix), down("B", mix)]  # two recipes of one refresh
        self.fine(plate, turned_down=once)
        self.fine(plate, turned_down=[*once, down("C", mix, "taste", "2027-02-02")])
        self.problem("turned down as odd: Banana, Fish", plate, turned_down=[*once, down("C", mix, at="2027-02-02")])
        self.fine(plate, turned_down=[down("A", ["fam-fish"]), down("B", ["fam-fish"], at="2027-02-02")])

    def test_an_answer_of_the_wrong_shape_never_raises(self):
        odd = [{}, None, [], "x", {"foods": "x"}, omelette(steps=[1]), omelette(steps="x"), omelette(foods=(EGGS, (["x"], 1))), omelette(foods=(("item-eggs", True), MUSHROOMS)), omelette(foods=(("item-eggs", float("nan")), MUSHROOMS)),
               omelette(foods=(("item-eggs", 10 ** 400), MUSHROOMS)), omelette(title=5), omelette(cookware=[["x"], 3, "cw-x"]), omelette(serves=True)]
        for answer in odd:
            with self.subTest(str(answer)[:80]):
                recipe, problems = self.check(answer)
                self.assertTrue(recipe is None and problems)
        self.fine(omelette(step("Serve.", "x", True, -1, 99, None)))
        for answer in (None, [], {"recipes": "x"}, {"recipes": [1, None]}):
            self.assertEqual(recipe_idea.checked_ideas(answer, wishes())[0], [])


class RulesTests(unittest.TestCase):
    def read(self, line):
        return recipe_idea.rules([line], ITEMS, FAMILIES)

    def test_foods_never_to_use(self):
        family = lambda *ids: {item["itemId"] for item in ITEMS if item["familyId"] in ids}
        for line, ruled_out in (
            ("No mushrooms", family("fam-mushroom")), ("I hate olives or chilli", family("fam-olives", "fam-chilli")), ("never use red onion", {"item-onion-red"}), ("no cream", family("fam-cream")),
            ("allergic to nuts", family("fam-almonds", "fam-walnuts", "fam-cashews", "fam-peanuts", "fam-peanut-butter")),
        ):
            with self.subTest(line):
                self.assertEqual(self.read(line), (ruled_out, []))

    def test_groups(self):
        vegetarian, vegan = self.read("vegetarian")[0], self.read("I'm vegan")[0]
        self.assertTrue({"item-bacon", "item-tuna", "item-stock-chicken", "item-prawns"} <= vegetarian)
        self.assertFalse({"item-eggs", "item-milk", "item-stock-vegetable"} & vegetarian)
        self.assertTrue(vegetarian | {"item-eggs", "item-milk", "item-honey", "item-mayonnaise"} <= vegan)

    def test_unclear_requests_are_left_to_gemini(self):
        for line in ("Not too much garlic", "no raw onion", "no chicken on Mondays", "don't mix fish with cheese or milk", "quick meals", "no pepper", "I love cheese", "", "vegetarian on Mondays"):
            with self.subTest(line):
                self.assertEqual(self.read(line), (set(), []))
        self.assertIn("no raw onion", wishes(requests=["no raw onion"]).parts()[1])


class ThreeTests(unittest.TestCase):
    def test_a_bad_one_does_not_lose_the_others(self):
        good, problems = recipe_idea.checked_ideas({"recipes": [omelette(), omelette(title="Bad", serves=99), BANANA]}, wishes())
        self.assertEqual(([recipe["title"] for recipe in good], len(problems)), (["Mushroom omelette", "Fried bananas"], 1))
        self.assertTrue(problems[0].startswith("Bad: serves"))
        self.assertTrue(recipe_idea.again(good, problems).startswith("Some of your recipes can't be used. Write 1 new ones, different from these good ones: Mushroom omelette, Fried bananas."))

    def test_the_same_dish_twice_is_one(self):
        same_title = dish("mushroom omelettes", [("item-banana", 1)], step("Fry the banana.", 0))
        good, _ = recipe_idea.checked_ideas({"recipes": [omelette(), same_title, omelette(title="Another name")]}, wishes())
        self.assertEqual(len(good), 1)
        self.assertEqual(len(recipe_idea.checked_ideas({"recipes": [omelette(title=f"Dish {n}", foods=((f"item-{n}", 1),)) for n in range(9)] + [BANANA]}, wishes())[0]), 0)  # only the first three are read


class VarietyTests(unittest.TestCase):
    """Three recipes have three main foods. Gemini was told so, and still gave three chicken dishes."""

    BREAST, THIGHS, DICED = (dish(f"Fried {name}", [(f"item-chicken-{name}", amount)], step("Fry the chicken.", 0)) for name, amount in (("breast", 2), ("thighs", 4), ("diced", 300)))
    CHEESE = dish("Cheese and rice", [("item-cheese-cheddar", 100), ("item-rice-basmati", 150)], step("Boil the rice and stir in the cheddar.", 0, 1))
    KITCHEN = [*FOOD, batch("item-chicken-thighs", 6, 60), batch("item-chicken-diced", 400, 1)]

    def setUp(self):
        without_plate_check(self)

    def make(self, *answers, first=("fam-chicken", "fam-cheese"), again=True):
        """(titles, the extra parts Gemini was asked with)"""
        asked, left = [], [answer and {"recipes": list(answer)} for answer in answers]
        good = recipe_idea.make_up(lambda extra: (asked.append(extra), left.pop(0))[1], wishes(self.KITCHEN, first=first), lambda: again, lambda problems: None)
        return [recipe["title"] for recipe in good], asked

    def test_a_repeat_is_asked_for_again(self):
        titles, asked = self.make([self.BREAST, self.THIGHS, self.DICED], [self.CHEESE, omelette(foods=(EGGS, MUSHROOMS, ("item-cheese-cheddar", 50)), steps=[*FRY, step("Scatter over the cheddar.", 2)])])
        self.assertEqual((titles, len(asked)), (["Fried breast", "Cheese and rice", "Mushroom omelette"], 2))
        self.assertIn("Write 2 new ones, different from these good ones: Fried breast.", asked[1])
        self.assertIn("Fried thighs: another recipe has the same main food, chicken. Give one without it", asked[1])

    def test_repeats_are_better_than_nothing(self):
        chicken = [self.BREAST, self.THIGHS, self.DICED]
        self.assertEqual(self.make(chicken, [self.CHEESE])[0], ["Fried breast", "Cheese and rice", "Fried thighs"])
        for second in (None, [], [self.THIGHS, self.DICED]):  # it failed, gave nothing, or gave chicken again
            with self.subTest(str(second)[:40]):
                self.assertEqual(self.make(chicken, second)[0], ["Fried breast", "Fried thighs", "Fried diced"])
        self.assertEqual(self.make(chicken, again=False), (["Fried breast", "Fried thighs", "Fried diced"], [None]))

    def test_only_chicken_picked_is_three_times_chicken(self):
        self.assertEqual(len(self.make([self.BREAST, self.THIGHS, self.DICED], first=["fam-chicken"])[1]), 1)

    def test_what_is_a_main_food(self):
        asked = wishes([*self.KITCHEN, batch("item-bacon", 6)])
        def main(answer):
            return recipe_idea._main_food(recipe_idea.checked_idea(answer, asked)[0], asked)
        self.assertEqual([main(one) for one in (self.BREAST, omelette(), self.CHEESE, BANANA)], ["fam-chicken", "fam-eggs", None, None])
        self.assertIsNone(main(dish("Pancakes", [("item-banana", 2), ("item-eggs", 1)], step("Fry the banana and egg.", 0, 1))))

    def test_the_log_does_not_say_which(self):
        self.assertEqual(recipe_idea.for_the_log(["Pie: another recipe has the same main food, chicken. Give one without it"]), "the same main food as another one")


class PlateTests(unittest.TestCase):
    """A main food, something filling and a vegetable, when the kitchen has them. Gemini was told so, and still gave chicken and carrots alone."""

    FULL = dish("Chicken and carrot rice", [("item-chicken-breast", 2), ("item-rice-basmati", 150), ("item-carrot", 2)],
                step("Slice the carrots and chicken.", 0, 2), step("Boil the rice for 12 minutes.", 1), step("Fry the chicken and carrots in a frying pan for 10 minutes.", 0, 2))
    NO_CARBS = dish("Chicken and carrots", [("item-chicken-breast", 2), ("item-carrot", 2)], step("Slice the carrots.", 1), step("Fry the chicken and carrots in a frying pan for 12 minutes.", 0, 1))
    A_CRUMB = dish("Cheesy carrot rice", [("item-rice-basmati", 150), ("item-carrot", 2), ("item-cheese-cheddar", 20)],
                   step("Boil the rice and carrots for 12 minutes.", 0, 1), step("Stir in the cheddar.", 2))
    FISH = dish("Fish with rice and onion", [("item-fish", 2), ("item-rice-basmati", 150), ("item-onion-brown", 1)],
                step("Slice the onion.", 2), step("Boil the rice for 12 minutes.", 1), step("Fry the fish and onion in a frying pan for 8 minutes.", 0, 2))

    def lacks(self, answer, asked=None):
        asked = asked or wishes()
        recipe, problems = recipe_idea.checked_idea(answer, asked)
        self.assertEqual(problems, [])
        return [problem.split(": ", 1)[1].split(" (")[0].split(",")[0] for problem in recipe_idea._unbalanced(recipe, asked)]

    def make(self, *answers):
        asked, left = [], [answer and {"recipes": list(answer)} for answer in answers]
        good = recipe_idea.make_up(lambda extra: (asked.append(extra), left.pop(0))[1], wishes(), lambda: True, lambda problems: None)
        return [recipe["title"] for recipe in good], asked

    def test_what_a_recipe_lacks(self):
        self.assertEqual(wishes().needed, ["protein", "carbs", "veg"])
        self.assertEqual([self.lacks(one) for one in (self.FULL, self.NO_CARBS, omelette(), self.A_CRUMB, BANANA)],
                         [[], ["it has nothing filling"], ["it has nothing filling"], ["it has no main food"], ["it has no main food", "it has nothing filling", "it has no vegetable"]])

    def test_amounts_are_for_one_person(self):
        self.assertEqual(self.lacks(dish("Big plate", [("item-chicken-breast", 1), ("item-rice-basmati", 300), ("item-carrot", 1)],
                                          step("Fry the chicken and carrots for 10 minutes.", 0, 2), step("Boil the rice.", 1), serves=4)), ["it has no main food", "it has no vegetable"])

    def test_one_is_asked_for_again_and_shown_when_nothing_better_comes(self):
        titles, asked = self.make([self.FULL, omelette(), self.A_CRUMB], [self.FISH])
        self.assertEqual(titles, ["Chicken and carrot rice", "Fish with rice and onion", "Mushroom omelette"])
        self.assertIn("Write 2 new ones, different from these good ones: Chicken and carrot rice.", asked[1])
        self.assertIn("Mushroom omelette: it has nothing filling (pasta, rice, potatoes or bread), or too little. Add one from KITCHEN", asked[1])
        for second in (None, [], [self.NO_CARBS]):  # it failed, gave nothing, or gave another that isn't a full plate
            with self.subTest(str(second)[:40]):
                self.assertEqual(len(self.make([self.FULL, omelette(), self.A_CRUMB], second)[0]), 3)

    def test_only_what_the_kitchen_has_enough_of(self):
        no_carbs = [batch("item-eggs", 6), batch("item-mushroom-chestnut", 250), batch("item-rice-basmati", 30)]
        self.assertEqual(wishes(no_carbs).needed, ["protein", "veg"])
        self.assertEqual(self.lacks(omelette(), wishes(no_carbs)), [])

    def test_a_request_can_rule_out_a_part(self):
        self.assertEqual(wishes(requests=["Vegan"]).needed, ["carbs", "veg"])

    def test_something_sweet_only_needs_to_be_filling(self):
        self.assertEqual(wishes(first=["fam-banana"]).needed, ["carbs"])
        self.assertEqual(wishes(first=["fam-banana", "fam-eggs"]).needed, ["protein", "carbs", "veg"])

    def test_the_log(self):
        self.assertEqual(recipe_idea.for_the_log(["Pie: it has no vegetable, or too little. Add one from KITCHEN"]), "it has no vegetable, or too little. Add one from KITCHEN")


class PatienceTests(unittest.TestCase):
    def test_it_all_fits_in_the_time_cloudflare_allows(self):
        last_pause, a_place = 5, 10
        self.assertLess(a_place + recipe_idea.PATIENCE + last_pause + gemini.WAIT, 100)
        self.assertLess(recipe_import.SECOND_TRY + gemini.PATIENCE + 2 + gemini.WAIT, 100)


BANANA = dish("Fried bananas", [("item-banana", 2)], step("Fry the bananas.", 0))
CARROTS = dish("Roast carrots", [("item-carrot", 4)], step("Roast the carrots.", 0))
BODY = {"familyIds": [], "cookwareIds": OWNED, "maxMinutes": None}


class IdeasTests(unittest.TestCase):
    def setUp(self):
        without_plate_check(self)
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        self.make(SETTINGS)
        self.client = self.person("cook@example.com")

    def make(self, settings):
        self.app = create_app({"MOCK_ACCOUNTS": False, "TESTING": True, "DATABASE": str(Path(self.folder) / "test.sqlite3"), "PASSWORD_METHOD": "pbkdf2:sha256:1", "MAIL": None, "AI": settings})

    def person(self, email, food=FOOD):
        client = self.app.test_client()
        client.post("/api/signup", json={"email": email, "password": "school-demo-pass", "displayName": "Secret Name"})
        for row in food:
            days = (date.fromisoformat(row["bestBeforeDate"]) - TODAY).days
            self.save(client, "foodBatches", row["batchId"], {**row, "bestBeforeDate": str(date.today() + timedelta(days=days))})
        return client

    def save(self, client, collection, record_id, record):
        self.assertLess(client.put(f"/api/data/{collection}/{record_id}", json=record).status_code, 300)

    def ask(self, *answers, body=BODY, client=None):
        """(status, what came back, the questions Gemini was asked)"""
        with mock.patch.object(gemini, "ask", side_effect=answers) as asked:
            response = (client or self.client).post("/api/import/ideas", json=body)
        return response.status_code, response.get_json(), [call.args for call in asked.call_args_list]

    def three(self):
        return {"recipes": [omelette(), BANANA, CARROTS]}

    def test_three_recipes(self):
        status, said, asked = self.ask(self.three())
        self.assertEqual((status, [recipe["title"] for recipe in said["recipes"]], len(asked)), (200, ["Mushroom omelette", "Fried bananas", "Roast carrots"], 1))
        self.assertEqual((asked[0][1], asked[0][4]), (recipe_idea.IDEAS, "medium"))

    def test_who_may_ask(self):
        self.assertEqual(self.ask(client=self.app.test_client())[:2], (401, {"error": "Log in first"}))
        self.make(None)
        self.assertEqual(self.ask(client=self.person("two@example.com"))[:2], (503, {"error": "PanPan can’t make recipes up yet"}))

    def test_what_may_be_asked(self):
        for change in ({"familyIds": "x"}, {"familyIds": [5]}, {"familyIds": None}, {"cookwareIds": ["x" * 101]}, {"cookwareIds": ["x"] * 201}, {"maxMinutes": 0}, {"maxMinutes": 601}, {"maxMinutes": True}, {"maxMinutes": "20"}):
            with self.subTest(change):
                self.assertEqual(self.ask(body={**BODY, **change})[0], 400)
        self.assertEqual([self.ask(body=body)[0] for body in ([], "x", {})], [400] * 3)

    def test_the_browser_can_not_claim_food_or_cookware(self):
        self.save(self.client, "cookwareItems", "cw-blender", {"cookwareId": "cw-blender", "cookwareName": "blender", "owned": False})
        self.save(self.client, "cookwareItems", "cw-hob", {"cookwareId": "cw-hob", "cookwareName": "hob", "owned": True})
        _, _, asked = self.ask(self.three(), {}, body={"familyIds": ["fam-salmon", "fam-nothing", "fam-eggs"], "cookwareIds": ["cw-hob", "cw-blender", "cw-x"], "maxMinutes": 45})
        food, rest = asked[0][2]
        self.assertNotIn("salmon", food)
        self.assertIn("USE FIRST: item-eggs\nCOOKWARE: cw-hob = hob\nTIME: at most 45", rest)

    def test_no_food(self):
        self.assertEqual(self.ask(client=self.person("empty@example.com", food=[]))[:2], (422, {"error": "There’s no food to cook with yet"}))

    def test_a_missing_one_is_asked_for_once_more(self):
        first = {"recipes": [omelette(), dish("Bad", [("item-salmon", 1)], step("Fry the salmon.", 0)), BANANA]}
        with self.assertLogs(self.app.logger, "WARNING") as logged:
            status, said, asked = self.ask(first, {"recipes": [CARROTS]})
        self.assertEqual((status, len(said["recipes"]), len(asked)), (200, 3, 2))
        self.assertTrue(asked[1][2][-1].startswith("Some of your recipes can't be used. Write 1 new"))
        self.assertIn("Bad: item-salmon is not in KITCHEN", asked[1][2][-1])
        self.assertIn("not in KITCHEN", logged.output[0])
        # What is good is shown, also when the second question fails
        for second in (gemini.AiProblem("x"), {"recipes": []}):
            status, said, _ = self.ask(first, second)
            self.assertEqual((status, len(said["recipes"])), (200, 2))

    def test_giving_up(self):
        gave_up = (502, {"error": "PanPan couldn’t make one up just now"})
        self.assertEqual(self.ask({"recipes": []}, {})[:2], gave_up)
        self.assertEqual(self.ask(gemini.AiProblem("x"))[:2], gave_up)
        self.assertEqual(self.ask(gemini.AiProblem("x", full=True))[:2], (503, {"error": "PanPan is busy. Try again in a minute"}))

    def test_a_slow_answer_is_not_asked_again(self):
        with mock.patch.object(recipe_import, "time") as clock:
            clock.monotonic.side_effect = [0, 31]
            status, _, asked = self.ask({"recipes": []})
        self.assertEqual((status, len(asked)), (502, 1))

    def test_the_limits(self):
        with mock.patch.object(gemini, "ask", return_value=self.three()) as ask:
            answers = [self.client.post("/api/import/ideas", json=BODY) for _ in range(41)]
        self.assertEqual((answers[39].status_code, answers[40].status_code, ask.call_count), (200, 429, 40))
        self.assertEqual(answers[40].get_json()["error"], "PanPan has made up enough for today. Try again tomorrow")
        # Link import shares the limit, and keeps its own words
        self.assertEqual(self.client.post("/api/import/recipe", json={"caption": "word " * 20}).get_json()["error"], "PanPan has read enough for today. Try again tomorrow")

    def test_a_second_try_counts(self):
        with mock.patch.object(gemini, "ask", return_value={"recipes": [omelette()]}) as ask:
            codes = [self.client.post("/api/import/ideas", json=BODY).status_code for _ in range(21)]
        self.assertEqual((codes[-2:], ask.call_count), ([200, 429], 40))

    def test_accounts_are_kept_apart_and_nothing_private_is_sent(self):
        self.save(self.client, "userProfiles", "user-1", {"userId": "user-1", "displayName": "Secret Name", "email": "cook@example.com", "recipeRequests": ["no olives please"], "recipeTurnedDown": [down("Egg soup", ["fam-eggs"])]})
        for recipe_id, title, kind in (("ai-1", "Golden eggs", "generated"), ("own-1", "Family secret pie", "manual")):
            self.save(self.client, "recipes", recipe_id, {"recipeId": recipe_id, "title": title, "sourceType": kind, "saved": True})
        mine = "\n".join(self.ask(self.three())[2][0][2])
        for words in ("no olives please", "Egg soup | Eggs | 20 | odd mix", "LIKED: \nGolden eggs"):
            self.assertIn(words, mine)
        for secret in ("Secret Name", "cook@example.com", "user-1", "Family secret pie"):
            self.assertNotIn(secret, mine)
        other = "\n".join(self.ask(self.three(), {}, client=self.person("other@example.com", food=[batch("item-banana", 3)]))[2][0][2])
        for words in ("item-eggs", "olives", "Egg soup", "Golden eggs"):
            self.assertNotIn(words, other)

    def test_records_of_the_wrong_shape(self):
        self.save(self.client, "userProfiles", "user-1", {"recipeRequests": {"a": 1}, "recipeTurnedDown": [5, {"title": "x", "familyIds": [["y"]], "reason": ["mix"], "minutes": "z", "at": 3}]})
        self.save(self.client, "recipes", "r", {"title": ["x"], "sourceType": "generated", "saved": True})
        self.save(self.client, "cookwareItems", "c", {"cookwareId": ["x"], "owned": True})
        self.assertEqual(self.ask(self.three())[0], 200)


class TryItTests(unittest.TestCase):
    def test_without_a_key_nothing_is_asked(self):
        with mock.patch.dict("os.environ", {"GEMINI_API_KEY": ""}), mock.patch.object(gemini, "ask") as ask, contextlib.redirect_stdout(io.StringIO()) as said:
            self.assertEqual(try_idea.main([]), 1)
        self.assertEqual((ask.called, "nothing was asked" in said.getvalue()), (False, True))

    def test_it_prints_both_versions_and_never_the_key(self):
        with mock.patch.object(gemini, "ai_settings", return_value=SETTINGS), mock.patch.object(gemini, "ask", return_value={"recipes": [{}]}) as ask, contextlib.redirect_stdout(io.StringIO()) as said:
            self.assertEqual(try_idea.main(["2", "--request", "No mushrooms"]), 0)
        self.assertEqual(ask.call_count, 4)  # each try asks once more, as the app does
        self.assertNotIn("mushroom-", ask.call_args.args[2][0])
        for words in ("asks once more", "real limit", "Gemini's recipes", "PanPan's versions", "there is no title"):
            self.assertIn(words, said.getvalue())
        self.assertNotIn("secret-key", said.getvalue())


if __name__ == "__main__":
    unittest.main()
