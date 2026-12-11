from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from .models import (
    Expense,
    HousekeepingTask,
    InventoryItem,
    MenuItem,
    RestaurantOrder,
    RestaurantOrderItem,
)


class HousekeepingTaskSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    room_number = serializers.CharField(source="room.room_number", read_only=True)
    assigned_to_name = serializers.CharField(
        source="assigned_to.get_full_name", read_only=True
    )

    class Meta:
        model = HousekeepingTask
        fields = [
            "id",
            "branch",
            "branch_name",
            "room",
            "room_number",
            "assigned_to",
            "assigned_to_name",
            "task_type",
            "priority",
            "status",
            "notes",
            "completed_at",
            "created_at",
        ]
        read_only_fields = ["id", "completed_at", "created_at"]


class MenuItemSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "branch",
            "branch_name",
            "name",
            "category",
            "description",
            "price",
            "is_available",
        ]


class RestaurantOrderItemWriteSerializer(serializers.Serializer):
    menu_item = serializers.PrimaryKeyRelatedField(queryset=MenuItem.objects.all())
    quantity = serializers.IntegerField(min_value=1)


class RestaurantOrderItemReadSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source="menu_item.name", read_only=True)

    class Meta:
        model = RestaurantOrderItem
        fields = ["id", "menu_item", "menu_item_name", "quantity", "unit_price", "subtotal"]


class RestaurantOrderSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    booking_code = serializers.CharField(source="reservation.booking_code", read_only=True)
    room_number = serializers.CharField(source="reservation.room.room_number", read_only=True)
    items = RestaurantOrderItemReadSerializer(many=True, read_only=True)
    order_items = RestaurantOrderItemWriteSerializer(many=True, write_only=True, required=False)

    class Meta:
        model = RestaurantOrder
        fields = [
            "id",
            "branch",
            "branch_name",
            "order_number",
            "table_number",
            "reservation",
            "booking_code",
            "room_number",
            "guest_name",
            "status",
            "total_amount",
            "notes",
            "items",
            "order_items",
            "created_at",
        ]
        read_only_fields = ["id", "order_number", "total_amount", "created_at"]

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop("order_items", [])
        order = RestaurantOrder.objects.create(**validated_data)
        for item in items_data:
            menu_item = item["menu_item"]
            RestaurantOrderItem.objects.create(
                order=order,
                menu_item=menu_item,
                quantity=item["quantity"],
                unit_price=menu_item.price,
                subtotal=(menu_item.price * item["quantity"]).quantize(Decimal("0.01")),
            )
        order.recalculate_total()
        return order


class InventoryItemSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = InventoryItem
        fields = [
            "id",
            "branch",
            "branch_name",
            "name",
            "sku",
            "category",
            "unit",
            "quantity",
            "reorder_level",
            "unit_cost",
            "is_low_stock",
            "updated_at",
        ]


class ExpenseSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    recorded_by_name = serializers.CharField(
        source="recorded_by.get_full_name", read_only=True
    )

    class Meta:
        model = Expense
        fields = [
            "id",
            "branch",
            "branch_name",
            "category",
            "title",
            "amount",
            "expense_date",
            "recorded_by",
            "recorded_by_name",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "recorded_by", "created_at"]
