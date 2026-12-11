from rest_framework import serializers
from .models import Invoice, Payment


class PaymentSerializer(serializers.ModelSerializer):
    received_by_name = serializers.CharField(
        source="received_by.get_full_name", read_only=True
    )
    method_display = serializers.CharField(source="get_method_display", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "invoice",
            "amount",
            "method",
            "method_display",
            "reference_number",
            "received_by",
            "received_by_name",
            "notes",
            "paid_at",
        ]
        read_only_fields = ["id", "received_by", "paid_at"]


class InvoiceSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    guest_name = serializers.CharField(source="guest.full_name", read_only=True)
    guest_phone = serializers.CharField(source="guest.phone", read_only=True)
    booking_code = serializers.CharField(source="reservation.booking_code", read_only=True)
    room_number = serializers.CharField(source="reservation.room.room_number", read_only=True)
    balance_due = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Invoice
        fields = [
            "id",
            "invoice_number",
            "reservation",
            "booking_code",
            "branch",
            "branch_name",
            "guest",
            "guest_name",
            "guest_phone",
            "room_number",
            "room_charges",
            "restaurant_charges",
            "other_charges",
            "discount_amount",
            "tax_rate",
            "tax_amount",
            "total_amount",
            "paid_amount",
            "balance_due",
            "status",
            "notes",
            "payments",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "invoice_number",
            "tax_amount",
            "total_amount",
            "paid_amount",
            "status",
            "created_at",
            "updated_at",
        ]
