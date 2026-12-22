from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from rest_framework.test import APITestCase

from catalog.models import Category, Product
from orders.models import Order


class FinalPlatformApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.customer = get_user_model().objects.create_user("player")
        cls.manager = get_user_model().objects.create_user("editor")
        cls.manager.user_permissions.add(
            Permission.objects.get(codename="change_order")
        )
        cls.category = Category.objects.create(slug="games", name="Игры")
        cls.game = Product.objects.create(
            category=cls.category,
            slug="large-box",
            sku="GAME-1",
            name="Тундра",
            pickup_only=True,
            stock=5,
            price=2100,
        )

    def test_customer_cannot_open_workplace_or_download_csv(self):
        self.client.force_authenticate(self.customer)
        for endpoint in ("products/", "sales/", "sales/export/"):
            with self.subTest(endpoint=endpoint):
                self.assertEqual(
                    self.client.get(f"/api/manager/{endpoint}").status_code, 403
                )

    def test_manager_can_modify_catalog(self):
        self.client.force_authenticate(self.manager)
        response = self.client.patch(
            f"/api/manager/products/{self.game.pk}/", {"stock": 11}
        )
        self.assertEqual(response.status_code, 200)
        self.game.refresh_from_db()
        self.assertEqual(self.game.stock, 11)

    def test_domain_filter(self):
        self.assertEqual(
            self.client.get("/api/catalog/products/?pickup_only=true").data["count"],
            1,
        )
        self.assertEqual(
            self.client.get("/api/catalog/products/?pickup_only=false").data["count"],
            0,
        )

    def test_pickup_rule_and_client_price(self):
        self.client.force_authenticate(self.customer)
        self.client.post("/api/cart/items/", {"product": self.game.pk, "quantity": 1})
        order = {
            "full_name": "Игрок",
            "email": "player@example.org",
            "phone": "+79130000000",
            "delivery_method": "courier",
            "address": "Тестовая 1",
            "total": "1.00",
        }
        response = self.client.post("/api/orders/", order)
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())
        self.game.refresh_from_db()
        self.assertEqual(self.game.stock, 5)
        response = self.client.post(
            "/api/orders/", {**order, "delivery_method": "pickup"}
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["total"], "2100.00")
        self.game.refresh_from_db()
        self.assertEqual(self.game.stock, 4)

    def test_report_rejects_reversed_period_and_exports_csv(self):
        self.client.force_authenticate(self.manager)
        query = {"start": "2026-10-10", "end": "2026-10-09"}
        self.assertEqual(self.client.get("/api/manager/sales/", query).status_code, 400)
        self.assertEqual(
            self.client.get("/api/manager/sales/export/", query).status_code, 400
        )
        response = self.client.get("/api/manager/sales/export/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("sales.csv", response["Content-Disposition"])
        self.assertIn("Выручка", response.content.decode("utf-8-sig"))
