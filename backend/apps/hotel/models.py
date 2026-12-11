import uuid
from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils import timezone


class HotelProfile(models.Model):
    """Singleton configuration for ZEMA Hotel HQ & global policies."""

    name = models.CharField(max_length=120, default="ZEMA Hotel")
    amharic_name = models.CharField(max_length=120, default="ዜማ ሆቴል")
    tagline = models.CharField(max_length=200, default="Stay Smart • Manage Better")
    currency = models.CharField(max_length=10, default="ETB")
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("15.00"))
    free_cancellation_hours = models.PositiveIntegerField(default=24)
    late_cancellation_fee_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("25.00")
    )
    support_email = models.EmailField(default="reservations@zema.et")
    support_phone = models.CharField(max_length=40, default="+251 11 667 8899")

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self) -> str:
        return self.name


class Branch(models.Model):
    name = models.CharField(max_length=120)
    code = models.CharField(max_length=20, unique=True)
    city = models.CharField(max_length=80)
    address = models.CharField(max_length=255)
    phone = models.CharField(max_length=40)
    email = models.EmailField(blank=True)
    description = models.TextField(blank=True)
    star_rating = models.PositiveSmallIntegerField(default=5)
    check_in_time = models.TimeField(default="14:00")
    check_out_time = models.TimeField(default="12:00")
    image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"


class RoomType(models.Model):
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name="room_types")
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=30)
    description = models.TextField(blank=True)
    base_price = models.DecimalField(max_digits=12, decimal_places=2)
    max_adults = models.PositiveSmallIntegerField(default=2)
    max_children = models.PositiveSmallIntegerField(default=1)
    bed_type = models.CharField(max_length=60, default="King Bed")
    size_sqm = models.PositiveIntegerField(default=32)
    amenities = models.JSONField(default=list, blank=True)
    image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ("branch", "code")
        ordering = ["branch", "base_price"]

    def __str__(self) -> str:
        return f"{self.branch.code} - {self.name}"


class RoomStatus(models.TextChoices):
    AVAILABLE = "AVAILABLE", "Available"
    OCCUPIED = "OCCUPIED", "Occupied"
    CLEANING = "CLEANING", "Cleaning"
    MAINTENANCE = "MAINTENANCE", "Maintenance"


class Room(models.Model):
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name="rooms")
    room_type = models.ForeignKey(RoomType, on_delete=models.PROTECT, related_name="rooms")
    room_number = models.CharField(max_length=20)
    floor = models.CharField(max_length=20, default="1")
    status = models.CharField(
        max_length=20, choices=RoomStatus.choices, default=RoomStatus.AVAILABLE
    )
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = ("branch", "room_number")
        ordering = ["branch", "room_number"]

    def __str__(self) -> str:
        return f"{self.branch.code} #{self.room_number} ({self.room_type.name})"


class Guest(models.Model):
    class IdType(models.TextChoices):
        NATIONAL_ID = "NATIONAL_ID", "National ID"
        PASSPORT = "PASSPORT", "Passport"
        DRIVER_LICENSE = "DRIVER_LICENSE", "Driver License"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="guest_profiles",
    )
    full_name = models.CharField(max_length=150)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40)
    id_type = models.CharField(
        max_length=20, choices=IdType.choices, default=IdType.NATIONAL_ID
    )
    id_number = models.CharField(max_length=60, blank=True)
    nationality = models.CharField(max_length=80, default="Ethiopian")
    vip_status = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.full_name} ({self.phone})"


class ReservationStatus(models.TextChoices):
    PENDING = "PENDING", "Pending"
    CONFIRMED = "CONFIRMED", "Confirmed"
    CHECKED_IN = "CHECKED_IN", "Checked In"
    CHECKED_OUT = "CHECKED_OUT", "Checked Out"
    CANCELLED = "CANCELLED", "Cancelled"


class ReservationSource(models.TextChoices):
    PORTAL = "PORTAL", "Customer Portal"
    WALK_IN = "WALK_IN", "Walk-in"
    PHONE = "PHONE", "Phone"


def generate_booking_code() -> str:
    return f"ZEMA-{uuid.uuid4().hex[:6].upper()}"


class Reservation(models.Model):
    booking_code = models.CharField(
        max_length=20, unique=True, default=generate_booking_code, editable=False
    )
    branch = models.ForeignKey(Branch, on_delete=models.PROTECT, related_name="reservations")
    room_type = models.ForeignKey(RoomType, on_delete=models.PROTECT, related_name="reservations")
    room = models.ForeignKey(
        Room, on_delete=models.SET_NULL, null=True, blank=True, related_name="reservations"
    )
    guest = models.ForeignKey(Guest, on_delete=models.PROTECT, related_name="reservations")
    customer_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="portal_reservations",
    )
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    adults = models.PositiveSmallIntegerField(default=1)
    children = models.PositiveSmallIntegerField(default=0)
    status = models.CharField(
        max_length=20, choices=ReservationStatus.choices, default=ReservationStatus.CONFIRMED
    )
    source = models.CharField(
        max_length=20, choices=ReservationSource.choices, default=ReservationSource.WALK_IN
    )
    nightly_rate = models.DecimalField(max_digits=12, decimal_places=2)
    nights = models.PositiveIntegerField(default=1)
    total_room_amount = models.DecimalField(max_digits=12, decimal_places=2)
    cancellation_fee = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    special_requests = models.TextField(blank=True)
    checked_in_at = models.DateTimeField(null=True, blank=True)
    checked_out_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    @classmethod
    def find_available_rooms(
        cls,
        branch_id: int,
        room_type_id: int,
        check_in_date,
        check_out_date,
        exclude_reservation_id=None,
    ):
        """Return rooms of the requested type free across [check_in_date, check_out_date)."""
        active_statuses = (
            ReservationStatus.PENDING,
            ReservationStatus.CONFIRMED,
            ReservationStatus.CHECKED_IN,
        )
        overlapping = cls.objects.filter(
            branch_id=branch_id,
            room_id__isnull=False,
            status__in=active_statuses,
            check_in_date__lt=check_out_date,
            check_out_date__gt=check_in_date,
        )
        if exclude_reservation_id:
            overlapping = overlapping.exclude(id=exclude_reservation_id)
        busy_room_ids = overlapping.values_list("room_id", flat=True)
        return (
            Room.objects.filter(branch_id=branch_id, room_type_id=room_type_id)
            .exclude(status=RoomStatus.MAINTENANCE)
            .exclude(id__in=busy_room_ids)
        )

    def calculate_cancellation_fee(self) -> Decimal:
        profile = HotelProfile.get_solo()
        check_in_dt = timezone.make_aware(
            timezone.datetime.combine(self.check_in_date, self.branch.check_in_time),
            timezone.get_current_timezone(),
        )
        hours_remaining = (check_in_dt - timezone.now()).total_seconds() / 3600.0
        if hours_remaining >= profile.free_cancellation_hours:
            return Decimal("0.00")
        return (
            self.total_room_amount * profile.late_cancellation_fee_percent / Decimal("100.00")
        ).quantize(Decimal("0.01"))

    def __str__(self) -> str:
        return f"{self.booking_code} - {self.guest.full_name}"
