"""Helper, not on class diagram · tests for the backend: the page it serves, accounts and logins, forgotten passwords, each account's own data, and what everyone shares."""

import sqlite3
import tempfile
import unittest
from unittest import mock
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path

from backend import mail
from backend.app import create_app
from backend.preview_commit import preview_commit

PASSWORD = "school-demo-pass"
MAIL = {"SMTP_HOST": "smtp.test", "SMTP_PORT": "465", "SMTP_USER": "resend", "SMTP_PASSWORD": "re_test", "MAIL_FROM": "PanPan <noreply@panpanapp.co.uk>"}
HTTPS = {"CF-Visitor": '{"scheme":"https"}'}


class BackendTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp_dir.cleanup)
        self.database_path = Path(self.temp_dir.name) / "test.sqlite3"
        self.app = self.make_app()

    def make_app(self, mock=False):
        return create_app({"MOCK_ACCOUNTS": mock, "TESTING": True, "DATABASE": str(self.database_path), "PASSWORD_METHOD": "pbkdf2:sha256:1", "MAIL": MAIL})

    def visitor(self, email=None):
        """A browser of its own; with an email, one that has just signed up."""
        client = self.app.test_client()
        if email:
            response = client.post("/api/signup", json={"email": email, "password": PASSWORD})
            self.assertEqual(response.status_code, 201)
        return client

    def rows(self, query):
        with closing(sqlite3.connect(self.database_path)) as database:
            return database.execute(query).fetchall()

    # ---- the page ----

    def test_the_page_is_served_and_told_to_use_the_database(self):
        response = self.visitor().get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn('<meta name="panpan-data" content="database">', response.text)
        self.assertEqual(self.visitor().get("/api/health").get_json(), {"status": "ok", "database": "sqlite"})

    def test_a_preview_says_which_commit_it_runs(self):
        self.assertNotIn("pp-preview-commit", self.visitor().get("/").text)
        self.app.config["PREVIEW_COMMIT"] = "e5cba04 · Use <b> & more"
        self.assertIn('<div class="pp-preview-commit">e5cba04 · Use &lt;b&gt; &amp; more</div>', self.visitor().get("/").text)

    def test_only_a_branch_on_the_pi_has_a_commit_to_show(self):
        def commit(folder, text):
            release = Path(self.temp_dir.name) / folder
            (release / "backend").mkdir(parents=True)
            if text:
                (release / "backend/commit.txt").write_text(text, encoding="utf-8")
            return preview_commit(release)

        self.assertEqual(commit("branches/feature-x/releases/e5cba04aaaaa", "e5cba04 · Café\n"), "e5cba04 · Café")
        self.assertEqual(commit("branches/feature-y/releases/e5cba04aaaaa", None), "e5cba04")
        self.assertEqual(commit("branches/feature-z/releases/e5cba04aaaaa", "$Format:%h$"), "e5cba04")
        self.assertIsNone(commit("branches/main/releases/e5cba04aaaaa", "e5cba04 · Café"))
        self.assertIsNone(commit("PanPan", "$Format:%h$"))

    def test_only_the_frontend_is_served(self):
        for path in ("/backend/app.py", "/backend/seed/starter.json", "/instance/panpan.sqlite3", "/CLAUDE.md"):
            self.assertEqual(self.visitor().get(path).status_code, 404, path)
        with self.visitor().get("/core/app.js") as response:
            self.assertEqual(response.status_code, 200)

    def test_the_page_can_be_installed(self):
        page = self.visitor().get("/").text
        for path, kind in (("app.webmanifest", "application/manifest+json"), ("favicon.png", "image/png"), ("app-icon-180.png", "image/png")):
            self.assertIn(f'href="design-system/assets/{path}"', page)
            with self.visitor().get(f"/design-system/assets/{path}") as response:
                self.assertEqual((response.status_code, response.mimetype), (200, kind))

    def test_http_visitors_are_sent_to_https(self):
        response = self.visitor().get("/?start=kitchen", headers={"CF-Visitor": '{"scheme":"http"}'})
        self.assertEqual((response.status_code, response.location), (308, "https://localhost/?start=kitchen"))

    # ---- accounts ----

    def test_signing_up_logs_in_and_never_stores_or_returns_the_password(self):
        client = self.visitor()
        response = client.post("/api/signup", json={"email": " Person@Example.com ", "password": PASSWORD})
        self.assertEqual(response.get_json(), {"account": {"email": "person@example.com"}})
        self.assertEqual(client.get("/api/session").get_json(), {"account": {"email": "person@example.com"}})
        token = client.get_cookie("panpan").value
        with closing(sqlite3.connect(self.database_path)) as database:
            dump = "\n".join(database.iterdump())
        self.assertNotIn(PASSWORD, dump)
        self.assertNotIn(token, dump)

    def test_passwords_are_hashed_with_scrypt(self):
        app = create_app({"DATABASE": str(self.database_path), "MOCK_ACCOUNTS": False})
        app.test_client().post("/api/signup", json={"email": "a@example.com", "password": PASSWORD})
        self.assertTrue(self.rows("SELECT password_hash FROM accounts")[0][0].startswith("scrypt:"))

    def test_sign_up_refuses_bad_details_and_a_second_account_with_one_email(self):
        client = self.visitor("a@example.com")
        for body in ([], {}, {"email": "a@b.co"}, {"email": 1, "password": PASSWORD}, {"email": "nope", "password": PASSWORD},
                     {"email": "b@example.com", "password": "short"}, {"email": "b" * 250 + "@example.com", "password": PASSWORD}):
            self.assertEqual(client.post("/api/signup", json=body).status_code, 400, body)
        self.assertEqual(client.post("/api/signup", json={"email": "A@example.com", "password": PASSWORD}).status_code, 409)

    def test_logging_out_and_in_again(self):
        client = self.visitor("a@example.com")
        old = client.get_cookie("panpan").value
        client.post("/api/logout", json={})
        self.assertIsNone(client.get("/api/session").get_json()["account"])
        client.set_cookie("panpan", old)
        self.assertEqual(client.get("/api/data").status_code, 401, "the old cookie is worth nothing")
        for email, password in (("a@example.com", "wrong-password"), ("nobody@example.com", PASSWORD)):
            response = client.post("/api/login", json={"email": email, "password": password})
            self.assertEqual((response.status_code, response.get_json()["error"]), (401, "Wrong email or password"))
        self.assertEqual(client.post("/api/login", json={"email": "A@Example.com", "password": PASSWORD}).status_code, 200)
        self.assertEqual(client.get("/api/data").status_code, 200)

    def test_guessing_a_password_is_stopped(self):
        self.visitor("a@example.com")
        client = self.visitor()
        for _ in range(10):
            self.assertEqual(client.post("/api/login", json={"email": "a@example.com", "password": "wrong"}).status_code, 401)
        self.assertEqual(client.post("/api/login", json={"email": "a@example.com", "password": PASSWORD}).status_code, 429)
        elsewhere = client.post("/api/login", json={"email": "a@example.com", "password": PASSWORD}, headers={"CF-Connecting-IP": "10.0.0.9"})
        self.assertEqual(elsewhere.status_code, 200, "its owner, somewhere else, still gets in")

    def test_an_expired_login_ends(self):
        client = self.visitor("a@example.com")
        with closing(sqlite3.connect(self.database_path)) as database, database:
            database.execute("UPDATE sessions SET expires_at = '2020-01-01T00:00:00+00:00'")
        self.assertEqual(client.get("/api/data").status_code, 401)

    def test_the_cookie_is_locked_down(self):
        client = self.visitor()
        body = {"email": "a@example.com", "password": PASSWORD}
        secure = client.post("/api/signup", json=body, headers=HTTPS).headers["Set-Cookie"]
        for part in ("__Host-panpan=", "Secure", "HttpOnly", "Path=/", "SameSite=Lax"):
            self.assertIn(part, secure)
        self.assertNotIn("Domain", secure)
        self.assertIn("HttpOnly", client.post("/api/login", json=body).headers["Set-Cookie"])

    def test_a_form_on_another_site_cant_act_for_you(self):
        client = self.visitor("a@example.com")
        for path in ("/api/logout", "/api/data/reset", "/api/login", "/api/signup"):
            self.assertEqual(client.post(path, data='{"a":1}', content_type="text/plain").status_code, 415, path)

    # ---- forgotten passwords ----

    def forgot(self, email, site="https://panpanapp.co.uk", headers=None):
        """Asks for a link: the answer, and the emails it sent as (to, text)."""
        with mock.patch("backend.passwords.send_email") as send:
            response = self.visitor().post("/api/forgot-password", json={"email": email}, base_url=site, headers=headers)
        return response, [(call.args[0], call.args[2]) for call in send.call_args_list]

    def token(self, email="a@example.com"):
        _, [(_, text)] = self.forgot(email)
        return text.split("https://panpanapp.co.uk/#reset=")[1].split()[0]

    def test_a_forgotten_password_can_be_changed_once_and_logs_out_everywhere(self):
        old = self.visitor("a@example.com")
        other = self.visitor("b@example.com")
        spare, token = self.token(), self.token(" A@Example.com ")
        with closing(sqlite3.connect(self.database_path)) as database:
            self.assertNotIn(token, "\n".join(database.iterdump()))
        client = self.visitor()
        self.assertEqual(client.post("/api/reset-password", json={"token": token, "password": "short"}).status_code, 400)
        response = client.post("/api/reset-password", json={"token": token, "password": "a-new-password"})
        self.assertEqual((response.status_code, response.get_json()), (200, {"account": {"email": "a@example.com"}}))
        self.assertEqual([who.get("/api/data").status_code for who in (client, old, other)], [200, 401, 200])
        for used in (token, spare, "", "nonsense"):
            self.assertEqual(client.post("/api/reset-password", json={"token": used, "password": "another-password"}).status_code, 400)
        logins = [self.visitor().post("/api/login", json={"email": "a@example.com", "password": word}).status_code for word in (PASSWORD, "a-new-password")]
        self.assertEqual(logins, [401, 200])

    def test_an_old_link_does_nothing(self):
        self.visitor("a@example.com")
        token = self.token()
        with closing(sqlite3.connect(self.database_path)) as database, database:
            database.execute("UPDATE password_resets SET expires_at = '2020-01-01T00:00:00+00:00'")
        self.assertEqual(self.visitor().post("/api/reset-password", json={"token": token, "password": "a-new-password"}).status_code, 400)

    def test_nobody_can_find_out_who_has_an_account(self):
        self.visitor("a@example.com")
        known, sent = self.forgot("a@example.com")
        unknown, none = self.forgot("nobody@example.com")
        self.assertEqual((known.status_code, known.get_json()), (unknown.status_code, unknown.get_json()))
        self.assertEqual((len(sent), none), (1, []))

    def test_links_only_go_to_our_own_sites(self):
        self.visitor("a@example.com")
        _, [(_, text)] = self.forgot("a@example.com", "https://my-branch.panpanapp.co.uk")
        self.assertIn("https://my-branch.panpanapp.co.uk/#reset=", text)
        for site in ("https://evil.example", "https://evilpanpanapp.co.uk", "https://panpanapp.co.uk.evil.example"):
            with mock.patch("builtins.print") as shown:
                self.assertEqual(self.forgot("a@example.com", site)[1], [], site)
            shown.assert_called_once()

    def test_an_inbox_cant_be_flooded(self):
        for number in range(5):
            self.assertEqual(self.forgot("a@example.com", headers={"CF-Connecting-IP": f"10.0.0.{number}"})[0].status_code, 200)
        self.assertEqual(self.forgot("a@example.com", headers={"CF-Connecting-IP": "10.0.0.9"})[0].status_code, 429)
        self.assertEqual(self.forgot("b@example.com")[0].status_code, 200)

    def test_a_site_without_the_email_settings_says_so(self):
        self.app.config["MAIL"] = None
        self.assertEqual(self.forgot("a@example.com")[0].status_code, 503)

    def test_the_email_is_sent_through_the_mail_service(self):
        with mock.patch("backend.mail.smtplib.SMTP_SSL") as service:
            mail.deliver(MAIL, "a@example.com", "Hello", "Some words")
        self.assertEqual(service.call_args.args, ("smtp.test", 465))
        server = service.return_value.__enter__.return_value
        server.login.assert_called_once_with("resend", "re_test")
        message = server.send_message.call_args.args[0]
        self.assertEqual((message["To"], message["From"], message.get_content()), ("a@example.com", MAIL["MAIL_FROM"], "Some words\n"))

    # ---- data ----

    def test_a_new_account_starts_with_an_empty_kitchen(self):
        data = self.visitor("a@example.com").get("/api/data").get_json()
        self.assertEqual([len(data[name]) for name in ("userProfiles", "inventoryStores", "storageLocations", "cookwareItems")], [1, 1, 16, 12])
        self.assertGreater(len(data["foodItems"]), 100)
        for name in ("foodBatches", "macroGoals", "nutritionLogs", "mealLogEntries"):
            self.assertNotIn(name, data)

    def test_each_account_sees_and_changes_only_its_own_data(self):
        a, b = self.visitor("a@example.com"), self.visitor("b@example.com")
        url = "/api/data/foodBatches/batch-1"
        a.put(url, json={"batchId": "batch-1", "amount": 1})
        self.assertNotIn("foodBatches", b.get("/api/data").get_json())
        b.put(url, json={"batchId": "batch-1", "amount": 2})
        b.delete(url)
        b.post("/api/data/reset", json={})
        self.assertEqual(a.get("/api/data").get_json()["foodBatches"], [{"batchId": "batch-1", "amount": 1}])

    def test_records_come_back_as_saved_and_keep_their_order(self):
        client = self.visitor("a@example.com")
        for record_id in ("z", "a"):
            client.put(f"/api/data/foodBatches/{record_id}", json={"id": record_id, "amount": 1})
        client.put("/api/data/foodBatches/z", json={"id": "z", "amount": 0.5, "name": "Jalapeño"})
        text = client.get("/api/data").get_data(as_text=True)
        self.assertEqual(client.get("/api/data").get_json()["foodBatches"], [{"id": "z", "amount": 0.5, "name": "Jalapeño"}, {"id": "a", "amount": 1}])
        self.assertLess(text.index('"id":"z"'), text.index('"amount":0.5'), "fields keep their order")
        self.assertEqual(client.delete("/api/data/foodBatches/z").get_json(), {"removed": True})
        self.assertEqual(client.delete("/api/data/foodBatches/z").get_json(), {"removed": False})

    def test_changes_sent_together_are_all_saved_or_none(self):
        client = self.visitor("a@example.com")
        client.put("/api/data/foodBatches/a", json={"id": "a", "amount": 1})
        put = {"method": "PUT", "collection": "foodBatches", "id": "b", "record": {"id": "b", "amount": 2}}
        gone = {"method": "DELETE", "collection": "foodBatches", "id": "a"}
        batches = lambda: client.get("/api/data").get_json().get("foodBatches", [])
        for bad, status in (
            ({"method": "PUT", "collection": "foodItems", "id": "x", "record": {}}, 403),
            ({"method": "PUT", "collection": "food-batches", "id": "x", "record": {}}, 404),
            ({"method": "PUT", "collection": "foodBatches", "id": "x"}, 400),
        ):
            self.assertEqual(client.post("/api/data/changes", json={"changes": [put, gone, bad]}).status_code, status)
            self.assertEqual(batches(), [{"id": "a", "amount": 1}], "nothing has changed")
        with mock.patch("backend.records.MAX_RECORDS", len(client.get("/api/data").get_json()["storageLocations"])):
            self.assertEqual(client.post("/api/data/changes", json={"changes": [gone, put]}).status_code, 507)
        self.assertEqual(batches(), [{"id": "a", "amount": 1}], "the removal is taken back too")
        self.assertEqual(client.post("/api/data/changes", json={"changes": [put, gone]}).get_json(), {"saved": True})
        self.assertEqual(batches(), [{"id": "b", "amount": 2}])
        self.assertEqual(client.post("/api/data/changes", json=[put]).status_code, 400)
        self.assertEqual(self.visitor().post("/api/data/changes", json={"changes": [put]}).status_code, 401)

    def test_what_cant_be_saved(self):
        client = self.visitor("a@example.com")
        self.assertEqual(client.put("/api/data/foodItems/item-milk", json={}).status_code, 403)
        self.assertEqual(client.delete("/api/data/foodFamilies/fam-milk").status_code, 403)
        self.assertEqual(client.put("/api/data/food-batches/x", json={}).status_code, 404)
        self.assertEqual(client.put("/api/data/foodBatches/x", json=[1]).status_code, 400)
        self.assertEqual(client.put("/api/data/foodBatches/x", json={"a": "x" * 70_000}).status_code, 413)

    def test_nothing_is_open_to_someone_who_is_not_logged_in(self):
        client = self.visitor()
        answers = [client.get("/api/data"), client.put("/api/data/foodBatches/x", json={}), client.delete("/api/data/foodBatches/x"), client.post("/api/data/reset", json={})]
        self.assertEqual([answer.status_code for answer in answers], [401] * 4)

    def test_reset_empties_the_account(self):
        client = self.visitor("a@example.com")
        client.put("/api/data/foodBatches/x", json={"batchId": "x"})
        client.post("/api/data/reset", json={})
        data = client.get("/api/data").get_json()
        self.assertNotIn("foodBatches", data)
        self.assertEqual(len(data["storageLocations"]), 16)

    def test_everyone_sees_the_recipes_and_nobody_changes_them(self):
        client = self.visitor()
        recipes = client.get("/api/recipes").get_json()
        self.assertEqual((len(recipes), recipes[0]["title"]), (9, "Chicken tomato pasta"))
        self.assertTrue(recipes[0]["ingredients"] and recipes[0]["steps"])
        self.assertGreater(len(client.get("/api/nutrition").get_json()), 100)
        self.assertEqual(client.post("/api/recipes", json=recipes[0]).status_code, 405)

    # ---- the mock accounts ----

    def log_in_as_test(self):
        client = self.app.test_client()
        self.assertEqual(client.post("/api/login", json={"email": "test", "password": "test"}).status_code, 200)
        return client

    def test_every_database_has_a_test_account_with_mock_data(self):
        self.visitor("a@example.com")  # a database that was there before
        for _ in range(2):  # and again on the next start
            self.app = self.make_app(mock=True)
            data = self.log_in_as_test().get("/api/data").get_json()
            self.assertGreater(len(data["foodBatches"]), 40)
            self.assertEqual([recipe["title"] for recipe in data["recipes"] if recipe["isMine"]], ["Garlic noodles", "Cheesy beans potato", "Garlic spinach pasta"])
            self.assertEqual(data["foodBatches"][0]["bestBeforeDate"], str(date.today() + timedelta(days=3)))
            meals = {meal["entryId"]: meal["eatenAt"] for meal in data["mealLogEntries"]}
            self.assertEqual((len(meals), meals["meal-seed-0-0"], meals["meal-seed-1-2"]), (25, f"{date.today()}T08:10:00", f"{date.today() - timedelta(days=1)}T19:12:00"))
            self.assertEqual((len(data["nutritionLogs"]), data["macroGoals"][0]["dailyEnergyKcal"]), (1, 2000))
            self.assertNotIn("inDays", str(data))
        self.assertEqual(self.rows("SELECT COUNT(*) FROM accounts"), [(3,)])

    def test_everyone_sees_mias_recipes_and_nobody_is_mia(self):
        self.app = self.make_app(mock=True)
        client = self.visitor("a@example.com")
        for reader in (client, self.log_in_as_test()):
            self.assertEqual({(recipe["title"], recipe["creatorName"]) for recipe in self.public(reader)},
                             {("Honey banana oats", "Mia"), ("Tomato soup", "Mia"), ("Spring onion eggs", "Mia")})
        # A copy someone saved mustn't take the place of hers after a restart
        [copied] = [recipe for recipe in self.public(client) if recipe["title"] == "Tomato soup"]
        client.put(f"/api/data/recipes/{copied['recipeId']}", json=copied)
        self.app = self.make_app(mock=True)
        self.assertEqual(len(self.public(self.log_in_as_test())), 3)
        for password in ("mia", "test", ""):
            self.assertIn(self.visitor().post("/api/login", json={"email": "mia", "password": password}).status_code, (400, 401))

    def test_the_test_account_is_put_right_each_day_and_by_starting_again(self):
        self.app = self.make_app(mock=True)
        client = self.log_in_as_test()
        other = self.visitor("a@example.com")
        for each in (client, other):
            each.put("/api/data/foodBatches/mine", json={"batchId": "mine"})
        ids = lambda who: [batch["batchId"] for batch in who.get("/api/data").get_json()["foodBatches"]]
        self.assertIn("mine", ids(client), "it stays for the day")
        with closing(sqlite3.connect(self.database_path)) as database, database:
            database.execute("UPDATE accounts SET created_at = '2020-01-01' WHERE email = 'test'")
        self.assertNotIn("mine", ids(client))
        client.delete("/api/data/foodBatches/batch-001")
        client.post("/api/data/reset", json={})
        self.assertIn("batch-001", ids(client))
        self.assertEqual(ids(other), ["mine"], "nobody else's is touched")

    def test_the_test_accounts_password_cant_be_changed(self):
        self.app = self.make_app(mock=True)
        response, emails = self.forgot("test")
        self.assertEqual((response.status_code, emails), (200, []))
        self.assertEqual(self.rows("SELECT * FROM password_resets"), [])
        self.assertEqual(self.visitor().post("/api/signup", json={"email": "test", "password": PASSWORD}).status_code, 400)
        with closing(sqlite3.connect(self.database_path)) as database, database:
            database.execute("UPDATE accounts SET password_hash = 'pbkdf2:sha256:1$a$b' WHERE email = 'test'")
        self.app = self.make_app(mock=True)
        self.log_in_as_test()

    # ---- the database the site already has ----

    # ---- people's own recipes ----

    def write_recipe(self, client, recipe_id="own-soup1", name="Sam", parts=True, **fields):
        """What the app saves for a recipe someone made themselves. Its parts can be left out."""
        if name is not None:
            client.put("/api/data/userProfiles/user-1", json={"userId": "user-1", "displayName": name})
        recipe = {"recipeId": recipe_id, "title": "Soup", "creatorName": "someone else", "isMine": True, "isPublic": True, "saved": True, **fields}
        self.assertEqual(client.put(f"/api/data/recipes/{recipe_id}", json=recipe).status_code, 200)
        if parts:
            for collection, key, part in (("recipeIngredients", "ingredientId", "i1"), ("recipeSteps", "stepId", "s1")):
                record = {key: f"{recipe_id}-{part}", "recipeId": recipe_id}
                client.put(f"/api/data/{collection}/{recipe_id}-{part}", json=record)

    def public(self, client):
        return client.get("/api/public-recipes").get_json()

    def test_a_public_recipe_is_seen_by_other_accounts_until_it_is_private_again(self):
        writer, reader = self.visitor("writer@example.com"), self.visitor("reader@example.com")
        self.write_recipe(writer, sourceUrl="https://www.tiktok.com/@a/video/1")
        [recipe] = self.public(reader)
        self.assertEqual((recipe["title"], recipe["creatorName"]), ("Soup", "Sam"), "the name comes from the writer's own profile")
        self.assertEqual((recipe["isMine"], recipe["saved"]), (False, False))
        self.assertEqual(recipe["sourceUrl"], "https://www.tiktok.com/@a/video/1")
        self.assertEqual([part["ingredientId"] for part in recipe["ingredients"]], ["own-soup1-i1"])
        self.assertEqual([part["stepId"] for part in recipe["steps"]], ["own-soup1-s1"])
        self.assertNotIn("writer@example.com", reader.get("/api/public-recipes").text)
        self.assertEqual(self.public(writer), [], "your own are not in the list: they are in your data")
        self.assertEqual(self.visitor().get("/api/public-recipes").status_code, 401)
        self.write_recipe(writer, isPublic=False)
        self.assertEqual(self.public(reader), [])

    def test_a_recipe_that_isnt_ready_or_isnt_yours_is_never_public(self):
        reader = self.visitor("reader@example.com")
        for number, options in enumerate((
            {"isPublic": False}, {"isMine": False}, {"parts": False}, {"name": None}, {"name": "  "}, {"name": "me@example.com"},
            {"title": ""}, {"title": 5}, {"recipe_id": "rec-veggie-omelette"}, {"title": "x" * 50_000},
        )):
            self.write_recipe(self.visitor(f"writer{number}@example.com"), **{"recipe_id": f"own-r{number}", **options})
            self.assertEqual(self.public(reader), [], options)

    def test_nobody_can_pass_off_a_copy_or_slip_in_a_script(self):
        writer, thief, reader = (self.visitor(f"{name}@example.com") for name in ("writer", "thief", "reader"))
        self.write_recipe(writer, sourceUrl="javascript:alert(1)")
        self.write_recipe(thief, name="Thief", title="Fake")
        [recipe] = self.public(reader)
        self.assertEqual((recipe["title"], recipe["sourceUrl"]), ("Soup", None))
        # A part named after someone else's recipe could overwrite theirs when it is saved
        thief.put("/api/data/recipeSteps/own-other-s1", json={"stepId": "own-other-s1", "recipeId": "own-fake"})
        self.write_recipe(thief, recipe_id="own-fake", name="Thief")
        fake = next(recipe for recipe in self.public(reader) if recipe["recipeId"] == "own-fake")
        self.assertEqual([part["stepId"] for part in fake["steps"]], ["own-fake-s1"])

    def test_deleting_or_starting_again_takes_public_recipes_away(self):
        writer, reader = self.visitor("writer@example.com"), self.visitor("reader@example.com")
        self.write_recipe(writer)
        writer.delete("/api/data/recipes/own-soup1")
        self.assertEqual(self.public(reader), [])
        self.write_recipe(writer, recipe_id="own-soup2")
        self.assertEqual(len(self.public(reader)), 1)
        writer.post("/api/data/reset", json={})
        self.assertEqual(self.public(reader), [])

    def test_data_survives_a_restart(self):
        self.visitor("a@example.com").put("/api/data/foodBatches/x", json={"batchId": "x"})
        self.app = self.make_app()
        client = self.visitor()
        client.post("/api/login", json={"email": "a@example.com", "password": PASSWORD})
        self.assertEqual(client.get("/api/data").get_json()["foodBatches"], [{"batchId": "x"}])
        self.assertEqual(self.rows("SELECT COUNT(*) FROM shared_records WHERE collection = 'recipes'"), [(9,)])

    def test_the_first_backends_database_still_works(self):
        from werkzeug.security import generate_password_hash

        self.database_path = Path(self.temp_dir.name) / "old.sqlite3"
        with closing(sqlite3.connect(self.database_path)) as database, database:
            database.executescript(
                "CREATE TABLE recipes (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', ingredients TEXT NOT NULL, steps TEXT NOT NULL, created_at TEXT NOT NULL);"
                "CREATE TABLE accounts (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, display_name TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);"
            )
            database.execute("INSERT INTO accounts VALUES ('1', 'old@example.com', ?, '', '2026-12-18')", (generate_password_hash(PASSWORD),))
        self.app = self.make_app()
        client = self.visitor()
        self.assertEqual(client.post("/api/login", json={"email": "old@example.com", "password": PASSWORD}).status_code, 200)
        self.assertEqual(len(client.get("/api/data").get_json()["storageLocations"]), 16, "it gets its empty kitchen")


if __name__ == "__main__":
    unittest.main()
