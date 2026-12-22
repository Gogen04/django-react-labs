from rest_framework.viewsets import ModelViewSet

from .models import Department, Employee
from .serializers import DepartmentSerializer, EmployeeSerializer


class EmployeeViewSet(ModelViewSet):
    queryset = Employee.objects.order_by("pk")
    serializer_class = EmployeeSerializer


class DepartmentViewSet(ModelViewSet):
    queryset = Department.objects.order_by("name")
    serializer_class = DepartmentSerializer
