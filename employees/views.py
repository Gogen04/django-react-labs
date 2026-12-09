import logging

from rest_framework import viewsets

from .models import Department, Employee
from .permissions import StrictDjangoModelPermissions
from .serializers import DepartmentSerializer, EmployeeSerializer

logger = logging.getLogger(__name__)


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.select_related("department").order_by("full_name")
    serializer_class = EmployeeSerializer
    permission_classes = [StrictDjangoModelPermissions]

    # perform_create и perform_destroy — без изменений (лаба №3)


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.order_by("name")
    serializer_class = DepartmentSerializer
    permission_classes = [StrictDjangoModelPermissions]
