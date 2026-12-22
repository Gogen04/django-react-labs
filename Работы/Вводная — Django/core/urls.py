from django.urls import path

from .views import MembershipCreateView, MembershipDetailView, MembershipListView, home

urlpatterns = [
    path("", home, name="home"),
    path("memberships/", MembershipListView.as_view(), name="membership-list"),
    path("memberships/new/", MembershipCreateView.as_view(), name="membership-create"),
    path("memberships/<int:pk>/", MembershipDetailView.as_view(), name="membership-detail"),
]
