from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.test import TestCase
from django.utils import timezone

from orders.models import Order
from orders.reports import sales_report


class SalesReportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.customer = get_user_model().objects.create_user("customer")
        cls.manager = get_user_model().objects.create_user("manager")
        cls.manager.user_permissions.add(Permission.objects.get(codename="view_order"))

    def test_customer_cannot_view_report(self):
        self.client.force_login(self.customer)
        self.assertEqual(self.client.get("/orders/reports/sales/").status_code, 403)

    def test_excludes_cancelled_with_fixed_query_count(self):
        for status, total in [(Order.Status.NEW, 100), (Order.Status.CANCELLED, 30)]:
            Order.objects.create(
                user=self.customer,
                status=status,
                total=total,
                subtotal=total,
                delivery_method=Order.Delivery.PICKUP,
            )
        today = timezone.localdate()
        with self.assertNumQueries(5):
            result = sales_report(today, today)
        self.assertEqual(result["summary"]["orders"], 2)
        self.assertEqual(result["summary"]["revenue"], Decimal("100.00"))

    def test_manager_can_download_csv(self):
        self.client.force_login(self.manager)
        response = self.client.get("/orders/reports/sales/?format=csv")
        self.assertEqual(response.status_code, 200)
        self.assertIn("sales.csv", response["Content-Disposition"])
