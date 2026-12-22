import csv
from datetime import timedelta

from django.contrib.auth.decorators import permission_required
from django.db.models import Avg, Count, DecimalField, ExpressionWrapper, F, Q, Sum
from django.http import HttpResponse
from django.shortcuts import render
from django.utils import timezone
from django.utils.dateparse import parse_date

from .models import Order, OrderItem


def sales_report(start, end):
    orders = Order.objects.filter(created_at__date__range=(start, end))
    sales = orders.exclude(status=Order.Status.CANCELLED)
    line_total = ExpressionWrapper(
        F("price") * F("quantity"), output_field=DecimalField()
    )
    products = (
        OrderItem.objects.filter(order__in=sales)
        .values("product_id", "product_name")
        .annotate(units=Sum("quantity"), revenue=Sum(line_total))
    )
    return {
        "summary": orders.aggregate(
            orders=Count("pk"),
            revenue=Sum("total", filter=~Q(status=Order.Status.CANCELLED), default=0),
            average=Avg("total", filter=~Q(status=Order.Status.CANCELLED), default=0),
        ),
        "statuses": list(
            orders.values("status").annotate(count=Count("pk")).order_by("status")
        ),
        "delivery": list(
            orders.values("delivery_method")
            .annotate(count=Count("pk"))
            .order_by("delivery_method")
        ),
        "top_units": list(products.order_by("-units", "product_name")[:10]),
        "top_revenue": list(products.order_by("-revenue", "product_name")[:10]),
    }


@permission_required("orders.view_order", raise_exception=True)
def report_view(request):
    today = timezone.localdate()
    try:
        start = parse_date(request.GET.get("start", "")) or today - timedelta(days=29)
        end = parse_date(request.GET.get("end", "")) or today
    except ValueError:
        return HttpResponse("Некорректная дата.", status=400)
    if start > end:
        return HttpResponse("Дата начала позже даты окончания.", status=400)
    report = sales_report(start, end)
    if request.GET.get("format") == "csv":
        return sales_report_csv(report)
    return render(request, "orders/report.html", {**report, "start": start, "end": end})


def sales_report_csv(report):
    response = HttpResponse("\ufeff", content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = 'attachment; filename="sales.csv"'
    writer = csv.writer(response)
    writer.writerow(["Заказы", "Выручка", "Средний чек"])
    writer.writerow(report["summary"].values())
    writer.writerow(["Товар", "Количество", "Выручка"])
    for row in report["top_revenue"]:
        name = row["product_name"]
        if name.startswith(("=", "+", "-", "@", "\t", "\r")):
            name = "'" + name
        writer.writerow([name, row["units"], row["revenue"]])
    return response
