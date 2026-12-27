"""Helper, not on class diagram · finds the recipe in a web page's HTML. Most recipe sites describe theirs for search engines (schema.org Recipe); otherwise it is the page's words."""

from __future__ import annotations

import html
import json
import re
from html.parser import HTMLParser

MAX_TEXT = 15_000  # characters handed on: longer than any recipe, short enough to be cheap
MIN_WORDS = 40  # a page with fewer is a login wall, or needs its scripts
NOT_CONTENT = {"script", "style", "noscript", "template", "svg", "nav", "header", "footer", "form", "aside", "iframe", "button", "select"}
BLOCKS = {"p", "li", "br", "div", "h1", "h2", "h3", "h4", "tr", "section", "article"}


def read_recipe_page(page):
    """(title, text) of a page. text is "" when there is nothing to read."""
    reader = _Reader()
    reader.feed(page)
    reader.close()
    recipe = next((found for script in reader.data for found in _recipes(_parse(script))), None)
    if recipe:
        return _words(recipe.get("name")), _recipe_text(recipe)[:MAX_TEXT]
    text = "\n".join(line for line in (" ".join(line.split()) for line in "".join(reader.text).splitlines()) if line)
    return " ".join("".join(reader.title).split()), text[:MAX_TEXT] if len(text.split()) >= MIN_WORDS else ""


class _Reader(HTMLParser):
    """Collects the page's title, its words, and its application/ld+json scripts."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.text, self.data = [], [], []
        self.skipping, self.inside = [], None

    def handle_starttag(self, tag, attrs):
        if tag == "script" and "ld+json" in (dict(attrs).get("type") or "").lower():
            self.data.append("")
            self.inside = "data"
        elif tag == "title" and not self.skipping and not self.title:
            self.inside = "title"
        if tag in NOT_CONTENT:
            self.skipping.append(tag)
        elif tag in BLOCKS:
            self.text.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "title"):
            self.inside = None
        if tag in self.skipping:  # also closes what was left open inside it
            del self.skipping[len(self.skipping) - 1 - self.skipping[::-1].index(tag):]

    def handle_data(self, data):
        if self.inside == "data":
            self.data[-1] += data
        elif self.inside == "title":
            self.title.append(data)
        elif not self.skipping:
            self.text.append(data)


def _parse(script):
    try:
        return json.loads(script, strict=False)  # some sites leave line breaks inside their strings
    except (ValueError, RecursionError):
        return None


def _recipes(node, depth=0):
    if depth > 6:
        return
    if isinstance(node, list):
        for item in node:
            yield from _recipes(item, depth + 1)
    elif isinstance(node, dict):
        kinds = node.get("@type")
        if "Recipe" in (kinds if isinstance(kinds, list) else [kinds]) and node.get("recipeIngredient"):
            yield node
        for key in ("@graph", "mainEntity", "mainEntityOfPage"):
            yield from _recipes(node.get(key), depth + 1)


def _recipe_text(recipe):
    lines = [f"Recipe: {_words(recipe.get('name'))}"]
    for key, label in (("recipeYield", "Serves or makes"), ("prepTime", "Preparation time"), ("cookTime", "Cooking time"), ("totalTime", "Total time"), ("tool", "Equipment")):
        value = _words(recipe.get(key))
        if value:
            lines.append(f"{label}: {value}")
    ingredients = recipe["recipeIngredient"]
    lines += ["Ingredients:", *(f"- {_words(item)}" for item in (ingredients if isinstance(ingredients, list) else [ingredients]))]
    return "\n".join([*lines, "Method:", *_steps(recipe.get("recipeInstructions"))])


def _steps(node, depth=0):
    """The method is one text, a list of texts, or steps that may sit in sections."""
    if depth > 4:
        return
    if isinstance(node, list):
        for item in node:
            yield from _steps(item, depth + 1)
    elif isinstance(node, dict) and node.get("itemListElement"):
        if node.get("name"):
            yield f"{_words(node['name'])}:"
        yield from _steps(node["itemListElement"], depth + 1)
    else:
        text = _words(node.get("text") or node.get("name")) if isinstance(node, dict) else _words(node)
        if text:
            yield f"- {text}"


def _words(value):
    """Plain words from a value that may be a number, a list, a named thing, or have HTML in it."""
    if isinstance(value, list):
        return ", ".join(filter(None, map(_words, value)))
    if isinstance(value, dict):
        return _words(value.get("name"))
    if not isinstance(value, (str, int, float)):
        return ""
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", html.unescape(str(value)))).split())
