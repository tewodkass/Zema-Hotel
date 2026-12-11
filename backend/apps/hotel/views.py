from datetime import date
from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import (
    IsFrontDeskOrManager,
    IsHotelStaff,
    IsOwnerOnly,
    IsOwnerOrManager,
    scope_queryset_by_branch,
)
from .models import (
    Branch,
    Guest,
    HotelProfile,
    Reservation,
    ReservationStatus,
    Room,
    RoomStatus,
    RoomType,
)
from .serializers import (
    BranchSerializer,
    GuestSerializer,
    HotelProfileSerializer,
    PortalBookingSerializer,
    ReservationCreateSerializer,
    ReservationSerializer,
    RoomSerializer,
    RoomTypeSerializer,
)


class HotelProfileView(APIView):
    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsOwnerOnly()]

    def get(self, request):
        profile = HotelProfile.get_solo()
        return Response(HotelProfileSerializer(profile).data)

    def patch(self, request):
        profile = HotelProfile.get_solo()
        serializer = HotelProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class BranchViewSet(viewsets.ModelViewSet):
    queryset = Branch.objects.prefetch_related("room_types", "rooms").all()
    serializer_class = BranchSerializer
    filterset_fields = ["city", "is_active"]
    search_fields = ["name", "code", "city", "address"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsOwnerOrManager()]


class RoomTypeViewSet(viewsets.ModelViewSet):
    serializer_class = RoomTypeSerializer
    filterset_fields = ["branch", "is_active"]
    search_fields = ["name", "code", "description"]

    def get_queryset(self):
        qs = RoomType.objects.select_related("branch").prefetch_related("rooms")
        if self.request.user.is_authenticated and self.request.user.is_hotel_staff:
            return scope_queryset_by_branch(qs, self.request.user)
        return qs.filter(is_active=True)

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [IsOwnerOrManager()]


class RoomViewSet(viewsets.ModelViewSet):
    serializer_class = RoomSerializer
    filterset_fields = ["branch", "room_type", "status", "floor"]
    search_fields = ["room_number", "room_type__name"]

    def get_queryset(self):
        qs = Room.objects.select_related("branch", "room_type")
        return scope_queryset_by_branch(qs, self.request.user)

    def get_permissions(self):
        if self.action in ("list", "retrieve", "mark_clean"):
            return [IsHotelStaff()]
        return [IsFrontDeskOrManager()]

    @action(detail=True, methods=["post"])
    def mark_clean(self, request, pk=None):
        room = self.get_object()
        room.status = RoomStatus.AVAILABLE
        room.save(update_fields=["status"])
        return Response(RoomSerializer(room).data)


class GuestViewSet(viewsets.ModelViewSet):
    queryset = Guest.objects.prefetch_related("reservations").all()
    serializer_class = GuestSerializer
    permission_classes = [IsFrontDeskOrManager]
    filterset_fields = ["vip_status", "nationality"]
    search_fields = ["full_name", "email", "phone", "id_number"]


class ReservationViewSet(viewsets.ModelViewSet):
    filterset_fields = ["branch", "status", "source", "check_in_date", "check_out_date"]
    search_fields = ["booking_code", "guest__full_name", "guest__phone", "room__room_number"]
    permission_classes = [IsFrontDeskOrManager]

    def get_queryset(self):
        qs = Reservation.objects.select_related(
            "branch", "room_type", "room", "guest", "invoice"
        )
        return scope_queryset_by_branch(qs, self.request.user)

    def get_serializer_class(self):
        if self.action == "create":
            return ReservationCreateSerializer
        return ReservationSerializer

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def check_in(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status not in (ReservationStatus.PENDING, ReservationStatus.CONFIRMED):
            return Response(
                {"detail": "Only pending or confirmed reservations can check in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        room_id = request.data.get("room_id")
        if room_id:
            room = Room.objects.filter(
                id=room_id, branch=reservation.branch, room_type=reservation.room_type
            ).first()
            if not room or room.status == RoomStatus.MAINTENANCE:
                return Response(
                    {"detail": "Selected room is unavailable."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            reservation.room = room
        elif not reservation.room:
            room = Reservation.find_available_rooms(
                reservation.branch_id,
                reservation.room_type_id,
                reservation.check_in_date,
                reservation.check_out_date,
                exclude_reservation_id=reservation.id,
            ).first()
            if not room:
                return Response(
                    {"detail": "No available rooms for check-in."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            reservation.room = room

        reservation.status = ReservationStatus.CHECKED_IN
        reservation.checked_in_at = timezone.now()
        reservation.save(update_fields=["room", "status", "checked_in_at"])

        if reservation.room:
            reservation.room.status = RoomStatus.OCCUPIED
            reservation.room.save(update_fields=["status"])

        from apps.billing.models import Invoice

        Invoice.sync_for_reservation(reservation)
        return Response(ReservationSerializer(reservation).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def check_out(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status != ReservationStatus.CHECKED_IN:
            return Response(
                {"detail": "Only checked-in reservations can check out."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reservation.status = ReservationStatus.CHECKED_OUT
        reservation.checked_out_at = timezone.now()
        reservation.save(update_fields=["status", "checked_out_at"])

        if reservation.room:
            reservation.room.status = RoomStatus.CLEANING
            reservation.room.save(update_fields=["status"])
            from apps.operations.models import HousekeepingTask

            HousekeepingTask.objects.create(
                branch=reservation.branch,
                room=reservation.room,
                task_type=HousekeepingTask.TaskType.CHECKOUT_CLEAN,
                priority=HousekeepingTask.Priority.HIGH,
                notes=f"Auto-scheduled after check-out ({reservation.booking_code}).",
            )

        return Response(ReservationSerializer(reservation).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def cancel(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status in (ReservationStatus.CHECKED_OUT, ReservationStatus.CANCELLED):
            return Response(
                {"detail": "Reservation cannot be cancelled in its current state."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        fee = reservation.calculate_cancellation_fee()
        reservation.status = ReservationStatus.CANCELLED
        reservation.cancellation_fee = fee
        reservation.cancelled_at = timezone.now()
        reservation.save(update_fields=["status", "cancellation_fee", "cancelled_at"])

        if reservation.room and reservation.room.status == RoomStatus.OCCUPIED:
            reservation.room.status = RoomStatus.CLEANING
            reservation.room.save(update_fields=["status"])

        from apps.billing.models import Invoice

        Invoice.sync_for_reservation(reservation)
        return Response(ReservationSerializer(reservation).data)


class PortalSearchView(APIView):
    """Public search across ZEMA branches & live room availability for given dates."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        city = request.query_params.get("city", "").strip()
        check_in_str = request.query_params.get("check_in")
        check_out_str = request.query_params.get("check_out")
        guests = int(request.query_params.get("guests", 1) or 1)

        check_in = date.fromisoformat(check_in_str) if check_in_str else date.today()
        check_out = (
            date.fromisoformat(check_out_str)
            if check_out_str
            else date.fromordinal(check_in.toordinal() + 1)
        )
        if check_out <= check_in:
            return Response(
                {"detail": "check_out must be after check_in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        branches = Branch.objects.filter(is_active=True).prefetch_related("room_types")
        if city:
            branches = branches.filter(city__icontains=city)

        results = []
        for branch in branches:
            room_type_cards = []
            for rt in branch.room_types.filter(is_active=True):
                if (rt.max_adults + rt.max_children) < guests:
                    continue
                avail_count = Reservation.find_available_rooms(
                    branch.id, rt.id, check_in, check_out
                ).count()
                data = RoomTypeSerializer(rt).data
                data["available_rooms"] = avail_count
                room_type_cards.append(data)

            b_data = BranchSerializer(branch).data
            b_data["room_types"] = room_type_cards
            results.append(b_data)

        return Response(
            {
                "check_in": check_in.isoformat(),
                "check_out": check_out.isoformat(),
                "nights": (check_out - check_in).days,
                "policy": HotelProfileSerializer(HotelProfile.get_solo()).data,
                "branches": results,
            }
        )


class PortalBookView(APIView):
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = PortalBookingSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        reservation = serializer.save()
        return Response(ReservationSerializer(reservation).data, status=status.HTTP_201_CREATED)


class PortalMyBookingsView(APIView):
    """Fetch customer bookings (authenticated user's bookings or lookup by booking_code + phone)."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        code = request.query_params.get("booking_code", "").strip().upper()
        phone = request.query_params.get("phone", "").strip()

        qs = Reservation.objects.select_related(
            "branch", "room_type", "room", "guest", "invoice"
        )
        if code:
            qs = qs.filter(booking_code=code)
            if phone:
                qs = qs.filter(guest__phone__icontains=phone)
        elif request.user.is_authenticated:
            qs = qs.filter(customer_user=request.user)
        else:
            return Response(
                {"detail": "Provide a booking_code or sign in to view your bookings."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(ReservationSerializer(qs, many=True).data)


class PortalCancelBookingView(APIView):
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request, pk):
        reservation = Reservation.objects.filter(pk=pk).select_related("branch", "guest").first()
        if not reservation:
            return Response({"detail": "Booking not found."}, status=status.HTTP_404_NOT_FOUND)

        if request.user.is_authenticated and reservation.customer_user_id == request.user.id:
            pass
        else:
            code = request.data.get("booking_code", "").strip().upper()
            if code != reservation.booking_code:
                return Response(
                    {"detail": "Booking code verification required to cancel."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if reservation.status in (
            ReservationStatus.CHECKED_IN,
            ReservationStatus.CHECKED_OUT,
            ReservationStatus.CANCELLED,
        ):
            return Response(
                {"detail": "This reservation can no longer be cancelled online."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fee = reservation.calculate_cancellation_fee()
        reservation.status = ReservationStatus.CANCELLED
        reservation.cancellation_fee = fee
        reservation.cancelled_at = timezone.now()
        reservation.save(update_fields=["status", "cancellation_fee", "cancelled_at"])

        from apps.billing.models import Invoice

        Invoice.sync_for_reservation(reservation)
        return Response(ReservationSerializer(reservation).data)
