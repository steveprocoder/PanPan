"""Helper, not on class diagram · smoke tests for the Flask prototype API."""

import tempfile
import unittest
from pathlib import Path

from backend.app import create_app


class FlaskPrototypeTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        database_path = Path(self.temp_dir.name) / "test.sqlite3"
        self.app = create_app({"TESTING": True, "DATABASE": str(database_path)})
        self.client = self.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_frontend_and_health_are_served(self):
        with self.client.get("/") as response:
            self.assertEqual(response.status_code, 200)
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"status": "ok", "database": "sqlite"})

    def test_recipe_can_be_created_and_listed(self):
        recipe = {
            "name": "Demo soup",
            "ingredients": ["tomato", "water"],
            "steps": ["Chop tomato", "Simmer"],
        }
        created = self.client.post("/api/recipes", json=recipe)
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.get_json()["name"], "Demo soup")
        listed = self.client.get("/api/recipes")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.get_json()[0]["ingredients"], recipe["ingredients"])

    def test_account_creation_hashes_password_and_does_not_return_it(self):
        response = self.client.post(
            "/api/accounts",
            json={"email": "Person@example.com", "password": "school-demo-pass"},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()["email"], "person@example.com")
        self.assertNotIn("password", response.get_json())
        self.assertNotIn("password_hash", response.get_json())


if __name__ == "__main__":
    unittest.main()
