from datetime import date
from decimal import Decimal
from rest_framework import serializers
from .models import (
    Branch,
    Guest,
    HotelProfile,
    Reservation,
    ReservationSource,
    ReservationStatus,
    Room,
    RoomType,
)


class HotelProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = HotelProfile
        fields = "__all__"


class RoomTypeSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    total_rooms = serializers.IntegerField(source="rooms.count", read_only=True)

    class Meta:
        model = RoomType
        fields = [
            "id",
            "branch",
            "branch_name",
            "name",
            "code",
            "description",
            "base_price",
            "max_adults",
            "max_children",
            "bed_type",
            "size_sqm",
            "amenities",
            "image_url",
            "is_active",
            "total_rooms",
        ]


class BranchSerializer(serializers.ModelSerializer):
    room_types = RoomTypeSerializer(many=True, read_only=True)
    total_rooms = serializers.IntegerField(source="rooms.count", read_only=True)

    class Meta:
        model = Branch
        fields = [
            "id",
            "name",
            "code",
            "city",
            "address",
            "phone",
            "email",
            "description",
            "star_rating",
            "check_in_time",
            "check_out_time",
            "image_url",
            "is_active",
            "total_rooms",
            "room_types",
            "created_at",
        ]


class RoomSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    room_type_name = serializers.CharField(source="room_type.name", read_only=True)
    base_price = serializers.DecimalField(
        source="room_type.base_price", max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = Room
        fields = [
            "id",
            "branch",
            "branch_name",
            "room_type",
            "room_type_name",
            "base_price",
            "room_number",
            "floor",
            "status",
            "notes",
        ]


class GuestSerializer(serializers.ModelSerializer):
    reservations_count = serializers.IntegerField(source="reservations.count", read_only=True)

    class Meta:
        model = Guest
        fields = [
            "id",
            "user",
            "full_name",
            "email",
            "phone",
            "id_type",
            "id_number",
            "nationality",
            "vip_status",
            "notes",
            "reservations_count",
            "created_at",
        ]


class ReservationSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    room_type_name = serializers.CharField(source="room_type.name", read_only=True)
    room_number = serializers.CharField(source="room.room_number", read_only=True)
    guest_name = serializers.CharField(source="guest.full_name", read_only=True)
    guest_phone = serializers.CharField(source="guest.phone", read_only=True)
    guest_email = serializers.CharField(source="guest.email", read_only=True)
    invoice_id = serializers.IntegerField(source="invoice.id", read_only=True)
    invoice_status = serializers.CharField(source="invoice.status", read_only=True)
    invoice_total = serializers.DecimalField(
        source="invoice.total_amount", max_digits=12, decimal_places=2, read_only=True
    )
    invoice_paid = serializers.DecimalField(
        source="invoice.paid_amount", max_digits=12, decimal_places=2, read_only=True
    )

    class Meta:
        model = Reservation
        fields = [
            "id",
            "booking_code",
            "branch",
            "branch_name",
            "room_type",
            "room_type_name",
            "room",
            "room_number",
            "guest",
            "guest_name",
            "guest_phone",
            "guest_email",
            "customer_user",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "status",
            "source",
            "nightly_rate",
            "nights",
            "total_room_amount",
            "cancellation_fee",
            "special_requests",
            "checked_in_at",
            "checked_out_at",
            "cancelled_at",
            "created_at",
            "invoice_id",
            "invoice_status",
            "invoice_total",
            "invoice_paid",
        ]
        read_only_fields = [
            "id",
            "booking_code",
            "nightly_rate",
            "nights",
            "total_room_amount",
            "cancellation_fee",
            "checked_in_at",
            "checked_out_at",
            "cancelled_at",
            "created_at",
        ]


class ReservationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reservation
        fields = [
            "id",
            "branch",
            "room_type",
            "room",
            "guest",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "source",
            "special_requests",
        ]

    def validate(self, attrs):
        check_in = attrs["check_in_date"]
        check_out = attrs["check_out_date"]
        if check_out <= check_in:
            raise serializers.ValidationError("Check-out date must be after check-in date.")
        room_type = attrs["room_type"]
        branch = attrs["branch"]
        if room_type.branch_id != branch.id:
            raise serializers.ValidationError("Selected room type does not belong to this branch.")

        available = Reservation.find_available_rooms(branch.id, room_type.id, check_in, check_out)
        room = attrs.get("room")
        if room:
            if room.branch_id != branch.id or room.room_type_id != room_type.id:
                raise serializers.ValidationError("Selected room does not match branch/room type.")
            if not available.filter(id=room.id).exists():
                raise serializers.ValidationError("Selected room is not available for these dates.")
        else:
            first_available = available.first()
            if not first_available:
                raise serializers.ValidationError(
                    "No rooms of this type are available for the selected dates."
                )
            attrs["room"] = first_available
        return attrs

    def create(self, validated_data):
        nights = (validated_data["check_out_date"] - validated_data["check_in_date"]).days
        rate = validated_data["room_type"].base_price
        total = (rate * nights).quantize(Decimal("0.01"))
        reservation = Reservation.objects.create(
            **validated_data,
            nightly_rate=rate,
            nights=nights,
            total_room_amount=total,
            status=ReservationStatus.CONFIRMED,
        )
        from apps.billing.models import Invoice

        Invoice.sync_for_reservation(reservation)
        return reservation


class PortalBookingSerializer(serializers.Serializer):
    branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.filter(is_active=True))
    room_type = serializers.PrimaryKeyRelatedField(queryset=RoomType.objects.filter(is_active=True))
    check_in_date = serializers.DateField()
    check_out_date = serializers.DateField()
    adults = serializers.IntegerField(min_value=1, default=1)
    children = serializers.IntegerField(min_value=0, default=0)
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=40)
    nationality = serializers.CharField(max_length=80, default="Ethiopian", required=False)
    special_requests = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["check_in_date"] < date.today():
            raise serializers.ValidationError("Check-in date cannot be in the past.")
        if attrs["check_out_date"] <= attrs["check_in_date"]:
            raise serializers.ValidationError("Check-out date must be after check-in date.")
        if attrs["room_type"].branch_id != attrs["branch"].id:
            raise serializers.ValidationError("Room type does not belong to the chosen branch.")

        available = Reservation.find_available_rooms(
            attrs["branch"].id,
            attrs["room_type"].id,
            attrs["check_in_date"],
            attrs["check_out_date"],
        )
        room = available.first()
        if not room:
            raise serializers.ValidationError(
                "No rooms are available for these dates at the selected branch."
            )
        attrs["assigned_room"] = room
        return attrs

    def create(self, validated_data):
        request = self.context.get("request")
        user = request.user if request and request.user.is_authenticated else None

        guest, _ = Guest.objects.get_or_create(
            phone=validated_data["phone"],
            defaults={
                "full_name": validated_data["full_name"],
                "email": validated_data["email"],
                "nationality": validated_data.get("nationality", "Ethiopian"),
                "user": user,
            },
        )
        if not guest.email and validated_data["email"]:
            guest.email = validated_data["email"]
            guest.save(update_fields=["email"])

        nights = (validated_data["check_out_date"] - validated_data["check_in_date"]).days
        rate = validated_data["room_type"].base_price
        total = (rate * nights).quantize(Decimal("0.01"))

        reservation = Reservation.objects.create(
            branch=validated_data["branch"],
            room_type=validated_data["room_type"],
            room=validated_data["assigned_room"],
            guest=guest,
            customer_user=user,
            check_in_date=validated_data["check_in_date"],
            check_out_date=validated_data["check_out_date"],
            adults=validated_data["adults"],
            children=validated_data["children"],
            status=ReservationStatus.CONFIRMED,
            source=ReservationSource.PORTAL,
            nightly_rate=rate,
            nights=nights,
            total_room_amount=total,
            special_requests=validated_data.get("special_requests", ""),
        )
        from apps.billing.models import Invoice

        Invoice.sync_for_reservation(reservation)
        return reservation
