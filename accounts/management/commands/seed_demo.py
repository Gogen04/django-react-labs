from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from orders.models import PromoCode


class Command(BaseCommand):
    help = "Создать данные для локальной демонстрации и сквозных тестов."

    @transaction.atomic
    def handle(self, *args, **options):
        call_command("seed_catalog", images=True, stdout=self.stdout)
        call_command("setup_groups", stdout=self.stdout)
        users = get_user_model().objects
        for username, staff in (("buyer", False), ("manager", True)):
            user, created = users.get_or_create(
                username=username,
                defaults={"email": f"{username}@example.com", "is_staff": staff},
            )
            if created:
                user.set_password(f"{username}12345")
                user.save(update_fields=["password"])
                if staff:
                    user.groups.add(Group.objects.get(name="Менеджеры магазина"))

        today = timezone.now()
        PromoCode.objects.get_or_create(
            code="STUDENT10",
            defaults={
                "discount_percent": 10,
                "valid_from": today - timedelta(days=1),
                "valid_until": today + timedelta(days=365),
            },
        )
        PromoCode.objects.get_or_create(
            code="EXPIRED10",
            defaults={
                "discount_percent": 10,
                "valid_from": today - timedelta(days=30),
                "valid_until": today - timedelta(days=1),
            },
        )
