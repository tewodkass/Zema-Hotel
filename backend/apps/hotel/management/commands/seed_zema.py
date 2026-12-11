from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from apps.accounts.models import User, UserRole
from apps.billing.models import Invoice, Payment, PaymentMethod
from apps.hotel.models import (
    Branch,
    Guest,
    HotelProfile,
    Reservation,
    ReservationSource,
    ReservationStatus,
    Room,
    RoomStatus,
    RoomType,
)
from apps.operations.models import (
    Expense,
    HousekeepingTask,
    InventoryItem,
    MenuItem,
    RestaurantOrder,
    RestaurantOrderItem,
)


class Command(BaseCommand):
    help = "Seeds realistic initial data for ZEMA Hotel (3 branches, rooms, staff, guests, orders)."

    @transaction.atomic
    def handle(self, *args, **options):
        if Branch.objects.exists():
            self.stdout.write(self.style.WARNING("ZEMA data already seeded. Skipping."))
            return

        HotelProfile.objects.get_or_create(
            pk=1,
            defaults={
                "name": "ZEMA Hotel",
                "amharic_name": "ዜማ ሆቴል",
                "tagline": "Stay Smart • Manage Better",
                "currency": "ETB",
                "tax_rate": Decimal("15.00"),
                "free_cancellation_hours": 24,
                "late_cancellation_fee_percent": Decimal("25.00"),
                "support_email": "reservations@zema.et",
                "support_phone": "+251 11 667 8899",
            },
        )

        bole = Branch.objects.create(
            name="ZEMA Bole Flagship",
            code="BOLE",
            city="Addis Ababa",
            address="Cameroon Street, Bole Medhanialem, Addis Ababa",
            phone="+251 11 667 1001",
            email="bole@zema.et",
            description="Five-star business & luxury flagship minutes from Bole International Airport, featuring rooftop dining and executive suites.",
            star_rating=5,
            image_url="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
        )
        piassa = Branch.objects.create(
            name="ZEMA Piassa Heritage",
            code="PIASSA",
            city="Addis Ababa",
            address="Churchill Avenue, Piassa, Addis Ababa",
            phone="+251 11 155 2002",
            email="piassa@zema.et",
            description="Boutique urban retreat in historic Addis Ababa blending timeless Ethiopian hospitality with smart room automation.",
            star_rating=4,
            image_url="https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80",
        )
        hawassa = Branch.objects.create(
            name="ZEMA Hawassa Lakeside",
            code="HAWASSA",
            city="Hawassa",
            address="Lake Hawassa Shore Boulevard, Hawassa",
            phone="+251 46 220 3003",
            email="hawassa@zema.et",
            description="Serene lakeside resort offering panoramic water views, garden bungalows, and signature Ethiopian cuisine.",
            star_rating=5,
            image_url="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
        )

        # Users & Employees
        owner = User.objects.create_user(
            username="owner",
            email="owner@zema.et",
            password="Zema@2026",
            first_name="Abebe",
            last_name="Tadesse",
            phone="+251 911 100001",
            role=UserRole.OWNER,
            job_title="General Director",
            monthly_salary=Decimal("85000.00"),
            is_staff=True,
            is_superuser=True,
        )
        mgr_bole = User.objects.create_user(
            username="manager_bole",
            email="manager.bole@zema.et",
            password="Zema@2026",
            first_name="Selamawit",
            last_name="Bekele",
            phone="+251 911 200002",
            role=UserRole.BRANCH_MANAGER,
            branch=bole,
            job_title="Bole Branch Manager",
            monthly_salary=Decimal("45000.00"),
        )
        rec_bole = User.objects.create_user(
            username="reception_bole",
            email="reception.bole@zema.et",
            password="Zema@2026",
            first_name="Dawit",
            last_name="Kebede",
            phone="+251 911 300003",
            role=UserRole.RECEPTIONIST,
            branch=bole,
            job_title="Senior Front Desk Officer",
            monthly_salary=Decimal("18000.00"),
        )
        hk_bole = User.objects.create_user(
            username="housekeeping_bole",
            email="hk.bole@zema.et",
            password="Zema@2026",
            first_name="Tigist",
            last_name="Alemu",
            phone="+251 911 400004",
            role=UserRole.HOUSEKEEPER,
            branch=bole,
            job_title="Housekeeping Supervisor",
            monthly_salary=Decimal("14000.00"),
        )
        User.objects.create_user(
            username="waiter_bole",
            email="waiter.bole@zema.et",
            password="Zema@2026",
            first_name="Yonas",
            last_name="Girma",
            phone="+251 911 500005",
            role=UserRole.WAITER,
            branch=bole,
            job_title="Lead Restaurant Captain",
            monthly_salary=Decimal("13500.00"),
        )
        customer_user = User.objects.create_user(
            username="guest",
            email="guest@zema.et",
            password="Zema@2026",
            first_name="Hanna",
            last_name="Mekonnen",
            phone="+251 911 888999",
            role=UserRole.CUSTOMER,
        )

        # Room Types & Rooms
        rt_specs = [
            (bole, "Deluxe King", "DLX-K", Decimal("7500.00"), 2, 1, "King Bed", 36, ["High-Speed WiFi", "Smart TV", "Airport Shuttle", "Breakfast Included"], ["101", "102", "103", "104"]),
            (bole, "ZEMA Executive Suite", "EXEC-S", Decimal("14500.00"), 3, 2, "King + Lounge", 62, ["Lounge Access", "Panoramic View", "Espresso Bar", "Breakfast Included", "Bathtub"], ["201", "202", "203"]),
            (piassa, "Heritage Queen", "HRT-Q", Decimal("5200.00"), 2, 1, "Queen Bed", 28, ["High-Speed WiFi", "Coffee Corner", "City View"], ["301", "302", "303"]),
            (piassa, "Diplomatic Suite", "DIP-S", Decimal("9800.00"), 2, 2, "King Bed", 48, ["Private Balcony", "Work Desk", "Breakfast Included"], ["401", "402"]),
            (hawassa, "Lakeview Villa", "LAKE-V", Decimal("11200.00"), 3, 2, "King + Sofa Bed", 55, ["Lakefront Terrace", "Breakfast Included", "Spa Access", "WiFi"], ["501", "502", "503"]),
            (hawassa, "Garden Standard", "GRD-STD", Decimal("6400.00"), 2, 1, "Queen Bed", 30, ["Garden Patio", "WiFi", "Breakfast Included"], ["504", "505"]),
        ]
        created_rooms = {}
        for branch, name, code, price, adults, children, bed, sqm, amenities, nums in rt_specs:
            rt = RoomType.objects.create(
                branch=branch,
                name=name,
                code=code,
                description=f"Refined {name} at {branch.name} with curated Ethiopian hospitality touches.",
                base_price=price,
                max_adults=adults,
                max_children=children,
                bed_type=bed,
                size_sqm=sqm,
                amenities=amenities,
            )
            for idx, num in enumerate(nums):
                r = Room.objects.create(
                    branch=branch,
                    room_type=rt,
                    room_number=num,
                    floor=num[0],
                    status=RoomStatus.AVAILABLE,
                )
                created_rooms[(branch.code, num)] = r

        # Guests
        g1 = Guest.objects.create(
            user=customer_user,
            full_name="Hanna Mekonnen",
            email="guest@zema.et",
            phone="+251 911 888999",
            id_type=Guest.IdType.PASSPORT,
            id_number="EP8849201",
            nationality="Ethiopian",
            vip_status=True,
        )
        g2 = Guest.objects.create(
            full_name="Daniel Tesfaye",
            email="daniel.t@example.com",
            phone="+251 912 345678",
            id_type=Guest.IdType.NATIONAL_ID,
            id_number="ET-AA-44021",
            nationality="Ethiopian",
        )
        g3 = Guest.objects.create(
            full_name="Claire Laurent",
            email="claire.l@example.com",
            phone="+33 6 12 34 56 78",
            id_type=Guest.IdType.PASSPORT,
            id_number="FR9920183",
            nationality="French",
            vip_status=True,
        )

        today = timezone.localdate()

        # Checked-in reservation
        r1 = created_rooms[("BOLE", "101")]
        r1.status = RoomStatus.OCCUPIED
        r1.save(update_fields=["status"])
        res1 = Reservation.objects.create(
            branch=bole,
            room_type=r1.room_type,
            room=r1,
            guest=g1,
            customer_user=customer_user,
            check_in_date=today - timedelta(days=1),
            check_out_date=today + timedelta(days=2),
            adults=2,
            status=ReservationStatus.CHECKED_IN,
            source=ReservationSource.PORTAL,
            nightly_rate=r1.room_type.base_price,
            nights=3,
            total_room_amount=r1.room_type.base_price * 3,
            checked_in_at=timezone.now() - timedelta(days=1),
        )

        # Upcoming confirmed reservation
        r2 = created_rooms[("BOLE", "201")]
        res2 = Reservation.objects.create(
            branch=bole,
            room_type=r2.room_type,
            room=r2,
            guest=g3,
            check_in_date=today,
            check_out_date=today + timedelta(days=3),
            adults=2,
            status=ReservationStatus.CONFIRMED,
            source=ReservationSource.PORTAL,
            nightly_rate=r2.room_type.base_price,
            nights=3,
            total_room_amount=r2.room_type.base_price * 3,
        )

        # Hawassa checked-in
        r3 = created_rooms[("HAWASSA", "501")]
        r3.status = RoomStatus.OCCUPIED
        r3.save(update_fields=["status"])
        res3 = Reservation.objects.create(
            branch=hawassa,
            room_type=r3.room_type,
            room=r3,
            guest=g2,
            check_in_date=today - timedelta(days=1),
            check_out_date=today + timedelta(days=1),
            adults=2,
            status=ReservationStatus.CHECKED_IN,
            source=ReservationSource.WALK_IN,
            nightly_rate=r3.room_type.base_price,
            nights=2,
            total_room_amount=r3.room_type.base_price * 2,
            checked_in_at=timezone.now() - timedelta(days=1),
        )

        # Restaurant Menu & Order charged to room
        m1 = MenuItem.objects.create(branch=bole, name="ZEMA Special Beyaynetu", category=MenuItem.Category.FOOD, price=Decimal("680.00"))
        m2 = MenuItem.objects.create(branch=bole, name="Bole Grilled Tibs", category=MenuItem.Category.FOOD, price=Decimal("950.00"))
        m3 = MenuItem.objects.create(branch=bole, name="Ethiopian Highland Macchiato", category=MenuItem.Category.BEVERAGE, price=Decimal("140.00"))
        MenuItem.objects.create(branch=hawassa, name="Fresh Lake Hawassa Tilapia", category=MenuItem.Category.FOOD, price=Decimal("820.00"))

        order = RestaurantOrder.objects.create(
            branch=bole,
            table_number="Room 101",
            reservation=res1,
            guest_name=g1.full_name,
            status=RestaurantOrder.Status.SERVED,
            created_by=rec_bole,
        )
        RestaurantOrderItem.objects.create(order=order, menu_item=m2, quantity=2, unit_price=m2.price, subtotal=m2.price * 2)
        RestaurantOrderItem.objects.create(order=order, menu_item=m3, quantity=2, unit_price=m3.price, subtotal=m3.price * 2)
        order.recalculate_total()

        # Sync Invoices & Record Partial/Full Payments
        inv1 = Invoice.sync_for_reservation(res1)
        inv2 = Invoice.sync_for_reservation(res2)
        inv3 = Invoice.sync_for_reservation(res3)
        Payment.objects.create(
            invoice=inv1,
            amount=Decimal("15000.00"),
            method=PaymentMethod.MOBILE_MONEY,
            reference_number="TELE-998120",
            received_by=rec_bole,
        )
        Payment.objects.create(
            invoice=inv3,
            amount=inv3.total_amount,
            method=PaymentMethod.CARD,
            reference_number="VISA-4410",
            received_by=owner,
        )

        # Housekeeping task
        r_clean = created_rooms[("BOLE", "102")]
        r_clean.status = RoomStatus.CLEANING
        r_clean.save(update_fields=["status"])
        HousekeepingTask.objects.create(
            branch=bole,
            room=r_clean,
            assigned_to=hk_bole,
            task_type=HousekeepingTask.TaskType.CHECKOUT_CLEAN,
            priority=HousekeepingTask.Priority.HIGH,
            status=HousekeepingTask.Status.IN_PROGRESS,
            notes="Prepare room for afternoon VIP arrival.",
        )

        # Inventory
        InventoryItem.objects.create(branch=bole, name="Egyptian Cotton Bed Sheets", sku="LIN-001", category=InventoryItem.Category.LINEN, unit="sets", quantity=45, reorder_level=15, unit_cost=Decimal("2400.00"))
        InventoryItem.objects.create(branch=bole, name="Artisan Bath Amenities Kit", sku="TOI-004", category=InventoryItem.Category.TOILETRIES, unit="boxes", quantity=6, reorder_level=10, unit_cost=Decimal("850.00"))
        InventoryItem.objects.create(branch=hawassa, name="Arabica Roasted Coffee Beans", sku="FB-012", category=InventoryItem.Category.FOOD_BEVERAGE, unit="kg", quantity=8, reorder_level=10, unit_cost=Decimal("920.00"))

        # Expenses
        Expense.objects.create(branch=bole, category=Expense.Category.UTILITIES, title="Bole Electricity & Backup Generator Fuel", amount=Decimal("18500.00"), expense_date=today - timedelta(days=2), recorded_by=mgr_bole)
        Expense.objects.create(branch=hawassa, category=Expense.Category.SUPPLIES, title="Fresh Lakefront Kitchen Supplies", amount=Decimal("9200.00"), expense_date=today - timedelta(days=1), recorded_by=owner)

        self.stdout.write(self.style.SUCCESS("ZEMA Hotel seed data created successfully!"))
