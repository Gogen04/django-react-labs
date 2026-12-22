from django.db import models
from django.urls import reverse


class Membership(models.Model):
    client_name = models.CharField("Клиент", max_length=150)
    plan = models.CharField("Тариф", max_length=80)
    start_date = models.DateField("Дата начала")
    is_active = models.BooleanField("Активен", default=True)

    class Meta:
        ordering = ["client_name", "pk"]
        verbose_name = "абонемент"
        verbose_name_plural = "абонементы"

    def __str__(self):
        return f"{self.client_name} — {self.plan}"

    def get_absolute_url(self):
        return reverse("membership-detail", kwargs={"pk": self.pk})
