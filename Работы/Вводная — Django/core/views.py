from django.forms import DateInput, ModelForm
from django.shortcuts import render
from django.views.generic import CreateView, DetailView, ListView

from .models import Membership


def home(request):
    return render(request, "core/home.html")


class MembershipListView(ListView):
    model = Membership


class MembershipDetailView(DetailView):
    model = Membership


class MembershipForm(ModelForm):
    class Meta:
        model = Membership
        fields = ("client_name", "plan", "start_date", "is_active")
        widgets = {"start_date": DateInput(attrs={"type": "date"}, format="%Y-%m-%d")}


class MembershipCreateView(CreateView):
    model = Membership
    form_class = MembershipForm
