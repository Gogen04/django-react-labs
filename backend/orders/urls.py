from django.urls import path

from . import views
from .reports import report_view

app_name = "orders"

urlpatterns = [
    path("reports/sales/", report_view, name="sales-report"),
    path("checkout/", views.CheckoutView.as_view(), name="checkout"),
    path("", views.OrderListView.as_view(), name="list"),
    path("<int:pk>/", views.OrderDetailView.as_view(), name="detail"),
    path("<int:pk>/cancel/", views.order_cancel, name="cancel"),
]
