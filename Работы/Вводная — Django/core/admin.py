from django.contrib import admin

from .models import Membership


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("client_name", "plan", "start_date", "is_active")
    list_filter = ("is_active", "plan")
    search_fields = ("client_name", "plan")
