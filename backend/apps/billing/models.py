import uuid
from decimal import Decimal
from django.conf import settings
from django.db import models
from django.db.models import Sum


def generate_invoice_number() -> str:
    return f"INV-{uuid.uuid4().hex[:6].upper()}"


class InvoiceStatus(models.TextChoices):
    UNPAID = "UNPAID", "Unpaid"
    PARTIAL = "PARTIAL", "Partially Paid"
    PAID = "PAID", "Paid"
    REFUNDED = "REFUNDED", "Refunded"


class Invoice(models.Model):
    invoice_number = models.CharField(
        max_length=24, unique=True, default=generate_invoice_number, editable=False
    )
    reservation = models.OneToOneField(
        "hotel.Reservation", on_delete=models.CASCADE, related_name="invoice"
    )
    branch = models.ForeignKey(
        "hotel.Branch", on_delete=models.PROTECT, related_name="invoices"
    )
    guest = models.ForeignKey(
        "hotel.Guest", on_delete=models.PROTECT, related_name="invoices"
    )
    room_charges = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    restaurant_charges = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    other_charges = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    discount_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("15.00"))
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    status = models.CharField(
        max_length=20, choices=InvoiceStatus.choices, default=InvoiceStatus.UNPAID
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @classmethod
    def sync_for_reservation(cls, reservation):
        from apps.hotel.models import HotelProfile, ReservationStatus

        profile = HotelProfile.get_solo()
        invoice, _ = cls.objects.get_or_create(
            reservation=reservation,
            defaults={
                "branch": reservation.branch,
                "guest": reservation.guest,
                "tax_rate": profile.tax_rate,
            },
        )
        if reservation.status == ReservationStatus.CANCELLED:
            room_charges = reservation.cancellation_fee
        else:
            room_charges = reservation.total_room_amount

        rest_sum = (
            reservation.restaurant_orders.exclude(status="CANCELLED").aggregate(
                total=Sum("total_amount")
            )["total"]
            or Decimal("0.00")
        )
        invoice.room_charges = room_charges
        invoice.restaurant_charges = rest_sum
        subtotal = max(
            Decimal("0.00"),
            invoice.room_charges
            + invoice.restaurant_charges
            + invoice.other_charges
            - invoice.discount_amount,
        )
        invoice.tax_amount = (subtotal * invoice.tax_rate / Decimal("100.00")).quantize(
            Decimal("0.01")
        )
        invoice.total_amount = (subtotal + invoice.tax_amount).quantize(Decimal("0.01"))
        invoice.recompute_payment_status(save=False)
        invoice.save()
        return invoice

    def recompute_payment_status(self, save=True):
        paid = (
            self.payments.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        )
        self.paid_amount = paid
        if self.total_amount <= Decimal("0.00") or paid >= self.total_amount:
            self.status = InvoiceStatus.PAID
        elif paid > Decimal("0.00"):
            self.status = InvoiceStatus.PARTIAL
        else:
            self.status = InvoiceStatus.UNPAID
        if save:
            self.save(update_fields=["paid_amount", "status", "updated_at"])

    @property
    def balance_due(self) -> Decimal:
        return max(Decimal("0.00"), self.total_amount - self.paid_amount)

    def __str__(self) -> str:
        return f"{self.invoice_number} ({self.guest.full_name})"


class PaymentMethod(models.TextChoices):
    CASH = "CASH", "Cash"
    CARD = "CARD", "Card"
    BANK_TRANSFER = "BANK_TRANSFER", "Bank Transfer"
    MOBILE_MONEY = "MOBILE_MONEY", "Mobile Money (Telebirr / CBE Birr)"


class Payment(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    method = models.CharField(
        max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.CASH
    )
    reference_number = models.CharField(max_length=80, blank=True)
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="received_payments",
    )
    notes = models.TextField(blank=True)
    paid_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-paid_at"]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        self.invoice.recompute_payment_status(save=True)

    def __str__(self) -> str:
        return f"{self.invoice.invoice_number} - {self.amount} ({self.method})"
