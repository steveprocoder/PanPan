# Flask backend

Serves the PanPan frontend, and keeps accounts and data in SQLite. It uses Flask, Python's own `sqlite3`, and `yt-dlp` for reading posts.

## Run locally

From the repository root, create and activate a virtual environment, then install `requirements.txt`:

- Windows PowerShell: `py -m venv .venv` then `.venv\Scripts\Activate.ps1`
- Raspberry Pi/Linux: `python3 -m venv .venv` then `source .venv/bin/activate`
- Install dependencies: `pip install -r requirements.txt`

Start the server from the repository root:

```text
python -m flask --app backend.app run --host 0.0.0.0 --port 5000
```

Open `http://127.0.0.1:5000`, or `http://<server-lan-ip>:5000` from a phone on the same Wi-Fi (the firewall must allow port 5000). This is for testing: `deploy/` runs the real site.

Run the tests with `python -m unittest backend.tests.test_app backend.tests.test_recipe_import backend.tests.test_recipe_idea`.

## Demo or database

`index.html` says which data the app uses, in `<meta name="panpan-data">`. The file says `hardcoded`, so Live Server shows the demo kitchen, with no accounts. Flask serves the same page saying `database`: you log in, and what you change is saved. Explore without an account, on the login screen, opens the demo there too and saves nothing.

## The database

`instance/panpan.sqlite3`, made on the first start and ignored by Git. On the Pi each branch has its own, so an account made on a preview doesn't exist on the main site.

| Table | What it holds |
|---|---|
| `accounts` | email and hashed password (scrypt) |
| `sessions` | who is logged in: a hash of each login cookie, and when it runs out (60 days) |
| `password_resets` | a hash of each forgotten password link, and when it runs out (30 minutes) |
| `account_records` | each account's own data: `account_id`, `collection` (`foodBatches`, `shoppingLists`, `receipts`, `recipes` for saved ones and people's own ...), `record_id` and the record as JSON |
| `shared_records` | what everyone sees: the food catalogue, the recipes and the nutrition values |

- Records are JSON, not a column per field, so a new datapoint is still one line in the frontend's schema (CLAUDE.md rule 7). SQLite can look inside: `SELECT json_extract(data, '$.itemId') FROM account_records WHERE collection = 'foodBatches'`.
- A database from before this version keeps its accounts; its old `recipes` table is left alone and no longer used.

## Mock accounts

Every database has two, on every branch and on the main site (`mock_accounts.py`), so there is always something to look at.

| Log in as | Password | What is in it |
|---|---|---|
| `test` | `test` | the demo's whole kitchen, lists, receipts and two saved recipes, and three recipes under Mine (one is a link not filled in yet) |
| `mia` | nobody can log in | three public recipes, which every account sees under Everyone |

- **`test` is put back once a day,** the first time it is opened, and by Start again. Its food would be out of date otherwise. Use your own account for anything you want to keep.
- Anyone can log in to it, so never put anything private there. Its password can't be changed.
- To leave them out, set `MOCK_ACCOUNTS` to `False` in `app.py`. Accounts that are there already stay.

## Seed data

`seed/shared.json` fills `shared_records` on every start. `seed/starter.json` is what a new account gets: an empty kitchen with its shelves, the usual cookware ticked, and the default settings.

`seed/mock-test.json` and `seed/mock-mia.json` are the mock accounts. A date in them is written as days from today: `inDays(3)`, or `inDays(-1)T08:10:00` with a time.

All are written from the frontend's seed files. After changing any of the demo's data, run `node tools/export-seeds.mjs` and commit the result. A test fails if you forget. Something taken out of the files stays in the database, because someone's kitchen may still use it.

## API

JSON in and out. Errors are `{ "error": "words to show" }`. A POST must be sent as `application/json`.

| Request | What it does | Log in first? |
|---|---|---|
| `GET /api/health` | is the backend up | no |
| `POST /api/signup` `{ email, password }` | make an account and log in. Passwords have 8 to 200 characters | no |
| `POST /api/login` `{ email, password }` | log in | no |
| `POST /api/logout` | log out | no |
| `POST /api/forgot-password` `{ email }` | email a link for choosing a new password. The answer never says whether there is an account | no |
| `POST /api/reset-password` `{ token, password }` | save the new password, log in, and log out everywhere else | no |
| `GET /api/session` | `{ account: { email } }`, or `{ account: null }` | no |
| `GET /api/recipes`, `GET /api/nutrition` | what everyone shares. Read only | no |
| `GET /api/public-recipes` | the recipes other people made and set to public, newest first (200 at most), with their ingredients, steps and the maker's name | yes |
| `GET /api/import` | `{ available }`: is there a key for reading links | yes |
| `POST /api/import/content` `{ link }` | a website's recipe or a post's caption: `{ title, caption, hasVideo }` | yes |
| `POST /api/import/evidence` `{ link }` | what a post's video says and shows, with times | yes |
| `POST /api/import/recipe` `{ caption, evidence }` | the recipe in those words, matched to the food catalogue. 422 when there is none | yes |
| `POST /api/import/ideas` `{ familyIds, cookwareIds, maxMinutes, localTime }` | up to three recipes made up from the account's own food: `{ recipes }`, each as `/recipe` gives it. `familyIds` are what to use first. `localTime` is the phone's own time (`2026-03-02T18:00:00`), for the aim below; without it there is none. 422 when there is no food | yes |
| `GET /api/data` | the account's collections and the food catalogue, at once | yes |
| `PUT /api/data/<collection>/<id>` | save one record | yes |
| `DELETE /api/data/<collection>/<id>` | remove one record | yes |
| `POST /api/data/changes` | `{ changes: [{ method, collection, id, record }] }`: save and remove several records, all or none | yes |
| `POST /api/data/reset` | empty the account and start again | yes |

## People's own recipes

They have no table of their own. A recipe someone makes is a record in their account like any other (`recipes`, `recipeIngredients`, `recipeSteps`) with `isMine: true`, so starting again and the backups cover it. `isPublic: true` also puts it in everyone else's `GET /api/public-recipes`.

- It shows the maker's name (`displayName` in their profile), never their email. A name with an @ in it is refused.
- It needs a title, an ingredient and a step. A copy someone saved is never published again.
- Private or deleted, it leaves the list at once. A copy someone else had saved stays with them.
- Nobody checks what people publish. To take one down: `UPDATE account_records SET data = json_set(data, '$.isPublic', json('false')) WHERE collection = 'recipes' AND record_id = '<id>'`.

## Reading recipe links

Google's Gemini turns a page, a caption or a video into a recipe. It needs a key from [Google AI Studio](https://aistudio.google.com/apikey) in the environment variable `GEMINI_API_KEY`. Without one, people type recipes in. Never put the key in Git.

- **On the Pi:** `sudo bash deploy/setup-ai.sh` asks for it.
- **On your PC,** in the PowerShell window that runs Flask: `$env:GEMINI_API_KEY = "<key>"`. It is forgotten when the window closes.
- `GEMINI_MODEL` changes the model (`gemini-3.5-flash-lite`).

How it works:

- **Websites:** most recipe sites describe the recipe for search engines (schema.org), which is short and exact. Otherwise the page's words are used.
- **Posts:** `yt-dlp` reads the caption. A caption of a few words only names the dish, so Gemini isn't asked about it. A video is only watched when the caption isn't a whole recipe. It is downloaded to a temporary folder, sent to Gemini and deleted; YouTube videos are opened by Gemini itself. Gemini hears the speech and reads the words on screen, so there is no separate transcription or OCR.
- **Foods are found by name** first, in the catalogue's names and aliases ("double cream" is cream), and by Gemini's choice after that. To have another food recognised, add an alias in `shared/catalogue/data/foodItems.seed.js` and run `node tools/export-seeds.mjs`.
- **Amounts.** Gemini writes a line for every amount a food is given, and `recipe_draft.py` adds them up: paprika on the chicken and in the flour is one paprika. Spoons are weighed in code (`SPOON_GRAMS`) when Gemini gives no weight or one that can't be right.
- **Cutting and peeling** in a list of ingredients ("2 carrots, sliced") becomes the first steps of the method, unless the method already says it. In a video it is part of the method.
- **Gemini's answers are checked** (`recipe_draft.py`): only foods and cookware PanPan has, amounts that make sense, and none where the recipe gives none. When its answer about a video has no foods or no steps, it is asked once more.
- **Links are a stranger's.** `safe_fetch.py` only opens public web addresses, so a link can't reach the Pi or the home network, and the words of a page can't do more than fill in a recipe.
- **Limits:** 40 questions a day for each account (a website takes 1, a video up to 3), 300 a day for everyone, and two links at once. They are in `recipe_import.py`, kept in memory, and count for each branch's site on its own.

What can go wrong:

- TikTok, Instagram and the others don't offer this and may block it or change. When posts stop working, raise the `yt-dlp` version in `requirements.txt`.
- A video can have 10 minutes and 25 MB. Private posts, and posts that need a login, can't be read.
- Some websites refuse to be read by a program.
- Why a link failed is in the log: `panpan logs <name>` on the Pi.

## Making recipes up

"Make something up" on Recipe ideas. It uses the same key as reading links, and the same limits: three recipes are one question, and a second try is another one.

- **The server reads the kitchen itself,** so the browser can't claim food that isn't there. Left out: expired food, meal prep, and food that a request in Settings rules out. At most 60 foods are sent: what to use first and the soonest to go off, with 28 places kept for main foods, carbs, vegetables and flavourings that would be left out, a new kind first (`RESERVED`). Otherwise a full kitchen sends no pasta, rice or tins: they go off last.
- **What Gemini gets:** the foods, cookware and time, the person's recipe requests, the last 12 recipes they turned down, and the titles of made-up recipes they saved. With an aim, also its two numbers, and each food's kcal and protein per 100 g. Never a name, an email, an account id, the title of any other recipe, the food log, the daily goals or what was eaten.
- **Every recipe is checked in code** (`recipe_idea.py`): each food is in the kitchen and there is enough of it, the method names no other food or cookware, raw meat, fish and eggs are cooked, no step takes longer than the cooking time, and it fits the time, the requests and what was turned down. Food names come from the database, never from Gemini.
- **Style.** The instructions quote a few steps of PanPan's own recipes, for how they sound, and foods are sent as people say them ("green pepper"). Some flavour, garlic in cloves and honest oven times are asked for, not checked.
- **When Google is busy** (a 503), the first question is tried again for up to 30 seconds before the person sees an error. Reading a link keeps to about 10.
- **Tidied in code:** titles are in sentence case ("Chicken and pepper pasta"), a pan brings the hob with it, and a step doesn't use a food that only goes in later, so the cooking screen doesn't show it too soon.
- **Three different main foods.** When two recipes have the same meat, fish or eggs, one is asked for again without it. A repeat is only shown when nothing better comes back. When only chicken is to be used first, all three may be chicken.
- **The whole kitchen.** What to use first (the picked foods, at most 8 kinds) is where a recipe starts. The instructions ask for the rest of the meal from everything sent, 5 to 8 foods when they are there, with different vegetables and fillings in the three. This is asked for, not checked.
- **A full plate.** Each recipe needs a main food (meat, fish, eggs, cheese, beans or tofu), something filling (pasta, rice, potatoes or bread) and a vegetable, enough of each for one person (`PLATE_GRAMS`). Only the parts there is enough of among the foods sent are needed, so a request like "Vegan" or an empty veg drawer asks for less. When what to use first is all sweet, such as bananas, only something filling is needed. A recipe without one is asked for again, with what it lacks, and only shown when nothing better comes back.
- **Fitting the macros** (`meal_aim.py`). Someone with Macro tracking on and saved goals gets an aim for one portion: what is left of the day's kcal and protein, on the phone's day, shared over the meals to come (3 before 11:00, 2 before 16:00, then 1). It is kept between 20% and 45% of the daily goal, and never under 300 kcal. Without saved goals the question is exactly what it was. Food going off, requests and a full plate come before the aim.
  - Each recipe's kcal and protein are counted from the nutrition values, never taken from Gemini. A recipe with a food whose values aren't known isn't judged.
  - More than 10% off the aim's kcal, all its amounts change alike, by at most 30%, to amounts people can measure. Never more than there is, and never below a full plate.
  - Still more than 25% off, it is asked for again in the one second question, and only shown when nothing better comes back.
  - Little protein is no reason to ask again: with three different main foods, few kitchens have enough for all three. The recipes with the most protein come first.
  - The aim is a guide. A food's own numbers (Food macros) stay on the phone, so the database's are used; oil and salt in the method aren't counted (a tablespoon of oil is about 120 kcal); and an entry with missing values makes what is left too high.
- **A bad recipe is dropped** without losing the others. The missing ones are asked for once more, unless the first answer took over 30 seconds, as Cloudflare stops a request at 100.
- **Requests** are read in code when they are clear ("No mushrooms", "Don't mix fish and cheese"). Any other wording is left to Gemini. They are not a safety check for allergies.
- **A food PanPan has never heard of** isn't noticed in a method: the check only knows the catalogue's names.
- **Why recipes were refused** is in the log, without the person's kitchen, requests, aim or account.

To try it by hand on the test account's mock kitchen, with a key in `GEMINI_API_KEY`: `python -m backend.try_idea 3 --request "No mushrooms" --aim 900`. It prints Gemini's recipes, PanPan's versions, the kcal and protein of a portion, and the problems. Every try uses the key's real limit.

## Email

Sent through [Resend](https://resend.com) with Python's own `smtplib`. The settings are environment variables: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (the API key) and `MAIL_FROM`. On the Pi, `deploy/setup-email.sh` asks for the key and sets them. Never put the key in Git.

On your own PC nothing is emailed: Forgot password prints its link in the terminal running Flask. Links are emailed only on `panpanapp.co.uk` and its previews (`SITE_DOMAIN` in `app.py`).

## Files

| File | What it does |
|---|---|
| `app.py` | puts the app together and serves the frontend |
| `accounts.py` | signing up, logging in and out, and limits on guessing passwords |
| `passwords.py` | forgotten passwords |
| `mail.py` | sends email |
| `records.py` | the data requests |
| `mock_accounts.py` | the test account, and Mia's public recipes |
| `public_recipes.py` | other people's public recipes |
| `recipe_import.py` | reading a recipe link and making recipes up: the requests and their limits |
| `safe_fetch.py` | opens a web page, public addresses only |
| `recipe_page.py` | finds the recipe in a page |
| `social_posts.py` | a post's caption and video |
| `gemini.py` | asks Gemini |
| `preview_commit.py`, `commit.txt` | which commit a branch's preview runs, for the corner of its page |
| `recipe_draft.py` | what Gemini is asked, and checking its answers |
| `recipe_idea.py` | "Make something up": what Gemini is told, and checking the recipes it invents |
| `meal_aim.py` | what one portion of a made-up recipe should come to, from the daily goals and today's log |
| `try_idea.py` | tries that by hand with the real Gemini |
| `database.py` | the tables, the connection and the seeds |

## Limits

- Emails are not checked when you sign up. Someone who mistypes theirs can't reset their password.
- The app loads your data when it opens. A change made on another phone shows the next time you open it.
- Limits on wrong passwords are kept in memory: they need the site to stay one process, as `deploy/systemd/panpan-web@.service` runs it.
