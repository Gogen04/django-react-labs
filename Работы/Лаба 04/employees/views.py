import logging

from rest_framework.viewsets import ModelViewSet

from .models import Department, Employee
from .serializers import DepartmentSerializer, EmployeeSerializer

logger = logging.getLogger(__name__)


class EmployeeViewSet(ModelViewSet):
    queryset = Employee.objects.select_related("department").order_by("pk")
    serializer_class = EmployeeSerializer

    def perform_create(self, serializer):
        employee = serializer.save()
        logger.info(
            "Создан сотрудник id=%s пользователем %s", employee.pk, self.request.user
        )

    def perform_destroy(self, instance):
        employee_id = instance.pk
        instance.delete()
        logger.warning(
            "Удалён сотрудник id=%s пользователем %s", employee_id, self.request.user
        )


class DepartmentViewSet(ModelViewSet):
    queryset = Department.objects.order_by("name")
    serializer_class = DepartmentSerializer
