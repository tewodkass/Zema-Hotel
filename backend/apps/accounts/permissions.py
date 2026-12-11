from rest_framework.permissions import BasePermission
from .models import UserRole


class IsHotelStaff(BasePermission):
    """Allows access only to authenticated ZEMA staff members (non-customers)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and (user.is_hotel_staff or user.is_superuser))


class IsOwnerOrManager(BasePermission):
    """Allows access only to Owner/HQ Admin or Branch Managers."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_superuser or user.role in (UserRole.OWNER, UserRole.BRANCH_MANAGER))
        )


class IsOwnerOnly(BasePermission):
    """Allows access only to the Hotel Owner / HQ Admin."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_owner_level)


class IsFrontDeskOrManager(BasePermission):
    """Allows access to Owner, Manager, Receptionist, and Cashier."""

    ALLOWED = (
        UserRole.OWNER,
        UserRole.BRANCH_MANAGER,
        UserRole.RECEPTIONIST,
        UserRole.CASHIER,
    )

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_superuser or user.role in self.ALLOWED)
        )


def scope_queryset_by_branch(queryset, user, branch_field="branch"):
    """Restricts branch-bound staff to their branch; Owner/HQ sees all branches."""
    if not user or not user.is_authenticated:
        return queryset.none()
    if user.is_owner_level or user.branch_id is None:
        return queryset
    return queryset.filter(**{f"{branch_field}_id": user.branch_id})
