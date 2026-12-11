from django.contrib.auth.models import AbstractUser
from django.db import models


class UserRole(models.TextChoices):
    OWNER = "OWNER", "Owner / HQ Admin"
    BRANCH_MANAGER = "BRANCH_MANAGER", "Branch Manager"
    RECEPTIONIST = "RECEPTIONIST", "Receptionist"
    CASHIER = "CASHIER", "Cashier"
    HOUSEKEEPER = "HOUSEKEEPER", "Housekeeper"
    WAITER = "WAITER", "Waiter / Restaurant Staff"
    CUSTOMER = "CUSTOMER", "Customer"


class User(AbstractUser):
    """Custom ZEMA user supporting both hotel staff roles and booking portal guests."""

    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=30, blank=True)
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.CUSTOMER,
    )
    branch = models.ForeignKey(
        "hotel.Branch",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="staff_members",
    )
    job_title = models.CharField(max_length=100, blank=True)
    monthly_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    REQUIRED_FIELDS = ["email"]

    @property
    def is_hotel_staff(self) -> bool:
        return self.role != UserRole.CUSTOMER

    @property
    def is_owner_level(self) -> bool:
        return self.role == UserRole.OWNER or self.is_superuser

    def __str__(self) -> str:
        return f"{self.get_full_name() or self.username} ({self.get_role_display()})"
