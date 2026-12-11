from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsHotelStaff, IsOwnerOrManager, scope_queryset_by_branch
from .models import (
    Expense,
    HousekeepingTask,
    InventoryItem,
    MenuItem,
    RestaurantOrder,
)
from .serializers import (
    ExpenseSerializer,
    HousekeepingTaskSerializer,
    InventoryItemSerializer,
    MenuItemSerializer,
    RestaurantOrderSerializer,
)


class HousekeepingTaskViewSet(viewsets.ModelViewSet):
    serializer_class = HousekeepingTaskSerializer
    permission_classes = [IsHotelStaff]
    filterset_fields = ["branch", "status", "priority", "room"]
    search_fields = ["room__room_number", "notes"]

    def get_queryset(self):
        qs = HousekeepingTask.objects.select_related("branch", "room", "assigned_to")
        return scope_queryset_by_branch(qs, self.request.user)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        task = self.get_object()
        task.mark_done()
        return Response(HousekeepingTaskSerializer(task).data)


class MenuItemViewSet(viewsets.ModelViewSet):
    serializer_class = MenuItemSerializer
    permission_classes = [IsHotelStaff]
    filterset_fields = ["branch", "category", "is_available"]
    search_fields = ["name", "description"]

    def get_queryset(self):
        qs = MenuItem.objects.select_related("branch")
        return scope_queryset_by_branch(qs, self.request.user)


class RestaurantOrderViewSet(viewsets.ModelViewSet):
    serializer_class = RestaurantOrderSerializer
    permission_classes = [IsHotelStaff]
    filterset_fields = ["branch", "status", "reservation"]
    search_fields = ["order_number", "table_number", "guest_name"]

    def get_queryset(self):
        qs = RestaurantOrder.objects.select_related(
            "branch", "reservation", "reservation__room", "created_by"
        ).prefetch_related("items__menu_item")
        return scope_queryset_by_branch(qs, self.request.user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get("status")
        if new_status not in RestaurantOrder.Status.values:
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)
        order.status = new_status
        order.save(update_fields=["status"])
        if order.reservation_id:
            from apps.billing.models import Invoice

            Invoice.sync_for_reservation(order.reservation)
        return Response(RestaurantOrderSerializer(order).data)


class InventoryItemViewSet(viewsets.ModelViewSet):
    serializer_class = InventoryItemSerializer
    permission_classes = [IsHotelStaff]
    filterset_fields = ["branch", "category"]
    search_fields = ["name", "sku"]

    def get_queryset(self):
        qs = InventoryItem.objects.select_related("branch")
        return scope_queryset_by_branch(qs, self.request.user)

    @action(detail=True, methods=["post"])
    def adjust(self, request, pk=None):
        item = self.get_object()
        try:
            delta = Decimal(str(request.data.get("delta", 0)))
        except Exception:
            return Response({"detail": "Invalid delta."}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = max(Decimal("0.00"), item.quantity + delta)
        item.save(update_fields=["quantity", "updated_at"])
        return Response(InventoryItemSerializer(item).data)


class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [IsOwnerOrManager]
    filterset_fields = ["branch", "category", "expense_date"]
    search_fields = ["title", "notes"]

    def get_queryset(self):
        qs = Expense.objects.select_related("branch", "recorded_by")
        return scope_queryset_by_branch(qs, self.request.user)

    def perform_create(self, serializer):
        serializer.save(recorded_by=self.request.user)
