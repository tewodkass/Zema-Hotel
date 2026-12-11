from datetime import date, timedelta
from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User, UserRole
from apps.billing.models import Invoice
from apps.hotel.models import Branch, Guest, HotelProfile, Reservation, ReservationStatus, Room, RoomStatus, RoomType
from apps.operations.models import HousekeepingTask, MenuItem


class ZemaHotelFlowTests(TestCase):
    def setUp(self):
        HotelProfile.get_solo()
        self.branch = Branch.objects.create(
            name="ZEMA Bole",
            code="BOLE",
            city="Addis Ababa",
            address="Bole Medhanialem",
            phone="+251116670000",
        )
        self.room_type = RoomType.objects.create(
            branch=self.branch,
            name="Deluxe King",
            code="DLX",
            base_price=Decimal("5000.00"),
            max_adults=2,
        )
        self.room = Room.objects.create(
            branch=self.branch,
            room_type=self.room_type,
            room_number="101",
            floor="1",
        )
        self.staff = User.objects.create_user(
            username="owner_test",
            email="owner_test@zema.et",
            password="Password123!",
            role=UserRole.OWNER,
            is_superuser=True,
        )
        self.client = APIClient()

    def test_portal_search_book_checkin_checkout_housekeeping_and_billing(self):
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        day_after = (date.today() + timedelta(days=3)).isoformat()

        # 1. Public portal search shows 1 available room
        search_res = self.client.get(
            f"/api/hotel/portal/search/?check_in={tomorrow}&check_out={day_after}&guests=2"
        )
        self.assertEqual(search_res.status_code, 200)
        self.assertEqual(search_res.data["branches"][0]["room_types"][0]["available_rooms"], 1)

        # 2. Public portal booking succeeds and prevents double-booking on same dates
        book_res = self.client.post(
            "/api/hotel/portal/book/",
            {
                "branch": self.branch.id,
                "room_type": self.room_type.id,
                "check_in_date": tomorrow,
                "check_out_date": day_after,
                "adults": 2,
                "full_name": "Dawit Bekele",
                "email": "dawit@example.com",
                "phone": "+251911000111",
            },
            format="json",
        )
        self.assertEqual(book_res.status_code, 201)
        res_id = book_res.data["id"]

        double_book = self.client.post(
            "/api/hotel/portal/book/",
            {
                "branch": self.branch.id,
                "room_type": self.room_type.id,
                "check_in_date": tomorrow,
                "check_out_date": day_after,
                "adults": 1,
                "full_name": "Second Guest",
                "email": "second@example.com",
                "phone": "+251911000222",
            },
            format="json",
        )
        self.assertEqual(double_book.status_code, 400)

        # 3. Staff login, check-in, charge restaurant order, check-out, complete housekeeping
        self.client.force_authenticate(user=self.staff)

        ci_res = self.client.post(f"/api/hotel/reservations/{res_id}/check_in/")
        self.assertEqual(ci_res.status_code, 200)
        self.room.refresh_from_db()
        self.assertEqual(self.room.status, RoomStatus.OCCUPIED)

        menu = MenuItem.objects.create(
            branch=self.branch, name="Tibs", category="FOOD", price=Decimal("1000.00")
        )
        ord_res = self.client.post(
            "/api/operations/restaurant-orders/",
            {
                "branch": self.branch.id,
                "reservation": res_id,
                "table_number": "Room 101",
                "order_items": [{"menu_item": menu.id, "quantity": 2}],
            },
            format="json",
        )
        self.assertEqual(ord_res.status_code, 201)

        invoice = Invoice.objects.get(reservation_id=res_id)
        # 2 nights * 5000 + 2000 restaurant = 12000 + 15% tax = 13800
        self.assertEqual(invoice.total_amount, Decimal("13800.00"))

        co_res = self.client.post(f"/api/hotel/reservations/{res_id}/check_out/")
        self.assertEqual(co_res.status_code, 200)
        self.room.refresh_from_db()
        self.assertEqual(self.room.status, RoomStatus.CLEANING)

        task = HousekeepingTask.objects.get(room=self.room)
        done_res = self.client.post(f"/api/operations/housekeeping/{task.id}/complete/")
        self.assertEqual(done_res.status_code, 200)
        self.room.refresh_from_db()
        self.assertEqual(self.room.status, RoomStatus.AVAILABLE)

    def test_free_cancellation_policy(self):
        future_in = (date.today() + timedelta(days=5)).isoformat()
        future_out = (date.today() + timedelta(days=7)).isoformat()
        book_res = self.client.post(
            "/api/hotel/portal/book/",
            {
                "branch": self.branch.id,
                "room_type": self.room_type.id,
                "check_in_date": future_in,
                "check_out_date": future_out,
                "adults": 1,
                "full_name": "Sara Tesfaye",
                "email": "sara@example.com",
                "phone": "+251911223344",
            },
            format="json",
        )
        self.assertEqual(book_res.status_code, 201)
        code = book_res.data["booking_code"]
        res_id = book_res.data["id"]

        cancel_res = self.client.post(
            f"/api/hotel/portal/bookings/{res_id}/cancel/",
            {"booking_code": code},
            format="json",
        )
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.data["status"], ReservationStatus.CANCELLED)
        self.assertEqual(Decimal(cancel_res.data["cancellation_fee"]), Decimal("0.00"))
