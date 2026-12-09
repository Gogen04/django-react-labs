from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class AccountAdmin(UserAdmin):
    fieldsets = (*UserAdmin.fieldsets, ("Компания", {"fields": ("phone", "employee")}))
    add_fieldsets = (
        *UserAdmin.add_fieldsets,
        ("Компания", {"fields": ("phone", "employee")}),
    )
