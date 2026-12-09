from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from catalog.models import Category, Product
from orders.models import PromoCode


class Command(BaseCommand):
    help = "Создать данные для локальной демонстрации и сквозных тестов."

    @transaction.atomic
    def handle(self, *args, **options):
        categories = {
            "family": (
                "Семейные",
                [
                    "Чайный экспресс",
                    "Почта Луны",
                    "Бумажный город",
                    "Пикник лис",
                    "Клуб фонарей",
                    "Речные огни",
                ],
            ),
            "strategy": (
                "Стратегии",
                [
                    "Медные острова",
                    "Пыльные орбиты",
                    "Тундра",
                    "Бастион",
                    "Рельсы севера",
                    "Цитадель ветров",
                ],
            ),
            "co-op": (
                "Кооперативные",
                [
                    "Архив туманов",
                    "Станция на льду",
                    "Глубокая вахта",
                    "Тоннель 19",
                    "Обратный сигнал",
                    "Маяк на рифе",
                ],
            ),
            "party": (
                "Для компании",
                [
                    "Поздний звонок",
                    "Шёпот улиц",
                    "Кто погасил свет?",
                    "Общий язык",
                    "Миг до старта",
                    "Чужая роль",
                ],
            ),
        }
        created_count = 0
        for slug, (name, games) in categories.items():
            category, _ = Category.objects.get_or_create(
                slug=slug, defaults={"name": name}
            )
            for index, title in enumerate(games, 1):
                _, created = Product.objects.get_or_create(
                    sku=f"{slug.upper()}-{index:02}",
                    defaults={
                        "name": title,
                        "slug": f"{slug}-{index}",
                        "category": category,
                        "description": f"Настольная игра из подборки «{name}». В комплекте правила и компоненты для партии.",
                        "price": 990 + 340 * index,
                        "stock": 6 + index,
                        "pickup_only": index == 6 and slug in {"strategy", "co-op"},
                    },
                )
                created_count += created
        self.stdout.write(f"Новых игр: {created_count}")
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
