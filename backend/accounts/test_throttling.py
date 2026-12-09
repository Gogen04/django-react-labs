from django.core.cache import cache
from django.test import TestCase


class TokenThrottleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def test_eleventh_login_returns_retry_after(self):
        payload = {"username": "not-a-demo-user", "password": "invalid-pass"}
        for _ in range(10):
            response = self.client.post(
                "/api/auth/token/", payload, REMOTE_ADDR="192.0.2.1"
            )
            self.assertEqual(response.status_code, 401)
        response = self.client.post(
            "/api/auth/token/", payload, REMOTE_ADDR="192.0.2.1"
        )
        self.assertEqual(response.status_code, 429)
        self.assertIn("Retry-After", response)
