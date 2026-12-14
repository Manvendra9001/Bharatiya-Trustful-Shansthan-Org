from rest_framework.permissions import BasePermission

from .models import Founder


def user_is_founder(user):
    """Returns True if the user is a superuser or has a Founder profile."""
    if not user or not user.is_authenticated:
        return False
    return user.is_superuser or Founder.objects.filter(user=user).exists()


class IsFounder(BasePermission):
    """Allows access only to authenticated users registered as Founders."""

    message = 'Founder access is required.'

    def has_permission(self, request, view):
        return user_is_founder(request.user)
