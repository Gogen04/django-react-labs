from datetime import timedelta

from django.db.models import Sum
from django.db.models.functions import TruncDay
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, serializers, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.routers import SimpleRouter
from rest_framework.views import APIView

from catalog.models import Product
from orders.models import Order
from orders.reports import sales_report, sales_report_csv


class IsManager(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.has_perm(
            "orders.change_order"
        )


class ManagedProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = (
            "id",
            "category",
            "name",
            "sku",
            "slug",
            "price",
            "old_price",
            "description",
            "stock",
            "image",
            "is_active",
            "pickup_only",
        )


class ManagedProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.order_by("name", "pk")
    serializer_class = ManagedProductSerializer
    permission_classes = [IsManager]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    http_method_names = ["get", "post", "patch", "head", "options"]


class PeriodSerializer(serializers.Serializer):
    start = serializers.DateField(required=False)
    end = serializers.DateField(required=False)

    def validate(self, attrs):
        today = timezone.localdate()
        start = attrs.get("start", today - timedelta(days=29))
        end = attrs.get("end", today)
        if start > end:
            raise serializers.ValidationError(
                {"end": "Дата окончания раньше даты начала."}
            )
        return {"start": start, "end": end}


class SummarySerializer(serializers.Serializer):
    orders = serializers.IntegerField()
    revenue = serializers.DecimalField(max_digits=16, decimal_places=2)
    average = serializers.DecimalField(max_digits=16, decimal_places=2)


class DailySerializer(serializers.Serializer):
    day = serializers.DateTimeField()
    revenue = serializers.DecimalField(max_digits=16, decimal_places=2)


class StatusSerializer(serializers.Serializer):
    status = serializers.CharField()
    count = serializers.IntegerField()


class TopProductSerializer(serializers.Serializer):
    product_name = serializers.CharField()
    units = serializers.IntegerField()
    revenue = serializers.DecimalField(max_digits=16, decimal_places=2)


class SalesSerializer(serializers.Serializer):
    summary = SummarySerializer()
    daily = DailySerializer(many=True)
    statuses = StatusSerializer(many=True)
    top_revenue = TopProductSerializer(many=True)


class SalesView(APIView):
    permission_classes = [IsManager]

    @extend_schema(parameters=[PeriodSerializer], responses=SalesSerializer)
    def get(self, request):
        period = PeriodSerializer(data=request.query_params)
        period.is_valid(raise_exception=True)
        start, end = period.validated_data.values()
        report = sales_report(start, end)
        report["daily"] = (
            Order.objects.filter(created_at__date__range=(start, end))
            .exclude(status=Order.Status.CANCELLED)
            .annotate(day=TruncDay("created_at"))
            .values("day")
            .annotate(revenue=Sum("total"))
            .order_by("day")
        )
        return Response(SalesSerializer(report).data)


class SalesCsvView(APIView):
    permission_classes = [IsManager]

    @extend_schema(
        parameters=[PeriodSerializer], responses={(200, "text/csv"): OpenApiTypes.STR}
    )
    def get(self, request):
        period = PeriodSerializer(data=request.query_params)
        period.is_valid(raise_exception=True)
        report = sales_report(**period.validated_data)
        return sales_report_csv(report)


router = SimpleRouter()
router.register("products", ManagedProductViewSet, basename="manager-product")
