import uuid
from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils import timezone


class HousekeepingTask(models.Model):
    class TaskType(models.TextChoices):
        CHECKOUT_CLEAN = "CHECKOUT_CLEAN", "Check-out Cleaning"
        DAILY_SERVICE = "DAILY_SERVICE", "Daily Room Service"
        DEEP_CLEAN = "DEEP_CLEAN", "Deep Cleaning"
        MAINTENANCE = "MAINTENANCE", "Maintenance Check"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        NORMAL = "NORMAL", "Normal"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        DONE = "DONE", "Done"

    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.CASCADE, related_name="housekeeping_tasks"
    )
    room = models.ForeignKey(
        "hotel.Room", on_delete=models.CASCADE, related_name="housekeeping_tasks"
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="housekeeping_tasks",
    )
    task_type = models.CharField(
        max_length=25, choices=TaskType.choices, default=TaskType.DAILY_SERVICE
    )
    priority = models.CharField(
        max_length=15, choices=Priority.choices, default=Priority.NORMAL
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    notes = models.TextField(blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def mark_done(self):
        from apps.hotel.models import RoomStatus

        self.status = self.Status.DONE
        self.completed_at = timezone.now()
        self.save(update_fields=["status", "completed_at"])
        if self.room.status == RoomStatus.CLEANING:
            self.room.status = RoomStatus.AVAILABLE
            self.room.save(update_fields=["status"])

    def __str__(self) -> str:
        return f"{self.room} - {self.get_task_type_display()} ({self.status})"


class MenuItem(models.Model):
    class Category(models.TextChoices):
        FOOD = "FOOD", "Food & Dining"
        BEVERAGE = "BEVERAGE", "Beverages"
        DESSERT = "DESSERT", "Desserts & Pastries"
        ROOM_SERVICE = "ROOM_SERVICE", "Room Service Special"

    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.CASCADE, related_name="menu_items"
    )
    name = models.CharField(max_length=120)
    category = models.CharField(
        max_length=20, choices=Category.choices, default=Category.FOOD
    )
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.price})"


def generate_order_number() -> str:
    return f"ORD-{uuid.uuid4().hex[:6].upper()}"


class RestaurantOrder(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PREPARING = "PREPARING", "Preparing"
        SERVED = "SERVED", "Served"
        BILLED = "BILLED", "Billed / Paid"
        CANCELLED = "CANCELLED", "Cancelled"

    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.CASCADE, related_name="restaurant_orders"
    )
    order_number = models.CharField(
        max_length=20, unique=True, default=generate_order_number, editable=False
    )
    table_number = models.CharField(max_length=20, blank=True)
    reservation = models.ForeignKey(
        "hotel.Reservation",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="restaurant_orders",
        help_text="If linked, order amount is automatically charged to the guest room invoice.",
    )
    guest_name = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="restaurant_orders",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def recalculate_total(self):
        total = sum((item.subtotal for item in self.items.all()), Decimal("0.00"))
        self.total_amount = total.quantize(Decimal("0.01"))
        self.save(update_fields=["total_amount"])
        if self.reservation_id:
            from apps.billing.models import Invoice

            Invoice.sync_for_reservation(self.reservation)

    def __str__(self) -> str:
        return f"{self.order_number} - {self.total_amount}"


class RestaurantOrderItem(models.Model):
    order = models.ForeignKey(
        RestaurantOrder, on_delete=models.CASCADE, related_name="items"
    )
    menu_item = models.ForeignKey(MenuItem, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    def save(self, *args, **kwargs):
        if not self.unit_price:
            self.unit_price = self.menu_item.price
        self.subtotal = (self.unit_price * self.quantity).quantize(Decimal("0.01"))
        super().save(*args, **kwargs)


class InventoryItem(models.Model):
    class Category(models.TextChoices):
        LINEN = "LINEN", "Linen & Housekeeping"
        FOOD_BEVERAGE = "FOOD_BEVERAGE", "Kitchen & Bar"
        TOILETRIES = "TOILETRIES", "Guest Toiletries"
        MAINTENANCE = "MAINTENANCE", "Maintenance & Supplies"

    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.CASCADE, related_name="inventory_items"
    )
    name = models.CharField(max_length=120)
    sku = models.CharField(max_length=40)
    category = models.CharField(
        max_length=20, choices=Category.choices, default=Category.LINEN
    )
    unit = models.CharField(max_length=30, default="pcs")
    quantity = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    reorder_level = models.DecimalField(max_digits=12, decimal_places=2, default=10)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("branch", "sku")
        ordering = ["name"]

    @property
    def is_low_stock(self) -> bool:
        return self.quantity <= self.reorder_level

    def __str__(self) -> str:
        return f"{self.name} ({self.quantity} {self.unit})"


class Expense(models.Model):
    class Category(models.TextChoices):
        UTILITIES = "UTILITIES", "Utilities (Power, Water, Internet)"
        PAYROLL = "PAYROLL", "Staff & Payroll"
        SUPPLIES = "SUPPLIES", "Kitchen & Room Supplies"
        MAINTENANCE = "MAINTENANCE", "Repairs & Maintenance"
        MARKETING = "MARKETING", "Marketing & Operations"
        OTHER = "OTHER", "Other"

    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.CASCADE, related_name="expenses"
    )
    category = models.CharField(
        max_length=20, choices=Category.choices, default=Category.SUPPLIES
    )
    title = models.CharField(max_length=150)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    expense_date = models.DateField(default=timezone.localdate)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_expenses",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-expense_date", "-created_at"]

    def __str__(self) -> str:
        return f"{self.title} - {self.amount}"
