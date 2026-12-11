from decimal import Decimal
from django.db.models import F, Sum
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsHotelStaff, scope_queryset_by_branch
from apps.billing.models import Invoice, Payment
from apps.hotel.models import Branch, Reservation, ReservationStatus, Room, RoomStatus
from apps.operations.models import Expense, HousekeepingTask, InventoryItem, RestaurantOrder


class DashboardReportView(APIView):
    """Comprehensive financial, occupancy, and operational dashboard metrics."""

    permission_classes = [IsHotelStaff]

    def get(self, request):
        branch_id = request.query_params.get("branch")
        user = request.user
        today = timezone.localdate()

        rooms_qs = scope_queryset_by_branch(Room.objects.all(), user)
        res_qs = scope_queryset_by_branch(Reservation.objects.all(), user)
        inv_qs = scope_queryset_by_branch(Invoice.objects.all(), user)
        pay_qs = scope_queryset_by_branch(Payment.objects.all(), user, branch_field="invoice__branch")
        exp_qs = scope_queryset_by_branch(Expense.objects.all(), user)
        hk_qs = scope_queryset_by_branch(HousekeepingTask.objects.all(), user)
        stock_qs = scope_queryset_by_branch(InventoryItem.objects.all(), user)
        rest_qs = scope_queryset_by_branch(RestaurantOrder.objects.all(), user)

        if branch_id:
            rooms_qs = rooms_qs.filter(branch_id=branch_id)
            res_qs = res_qs.filter(branch_id=branch_id)
            inv_qs = inv_qs.filter(branch_id=branch_id)
            pay_qs = pay_qs.filter(invoice__branch_id=branch_id)
            exp_qs = exp_qs.filter(branch_id=branch_id)
            hk_qs = hk_qs.filter(branch_id=branch_id)
            stock_qs = stock_qs.filter(branch_id=branch_id)
            rest_qs = rest_qs.filter(branch_id=branch_id)

        total_rooms = rooms_qs.count()
        occupied_rooms = rooms_qs.filter(status=RoomStatus.OCCUPIED).count()
        available_rooms = rooms_qs.filter(status=RoomStatus.AVAILABLE).count()
        cleaning_rooms = rooms_qs.filter(status=RoomStatus.CLEANING).count()
        maintenance_rooms = rooms_qs.filter(status=RoomStatus.MAINTENANCE).count()
        occupancy_rate = round((occupied_rooms / total_rooms) * 100, 1) if total_rooms else 0.0

        total_billed = inv_qs.aggregate(total=Sum("total_amount"))["total"] or Decimal("0.00")
        total_collected = pay_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        total_expenses = exp_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        restaurant_revenue = (
            rest_qs.exclude(status="CANCELLED").aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )
        net_profit = total_collected - total_expenses

        branches_qs = Branch.objects.filter(is_active=True)
        if not user.is_owner_level and user.branch_id:
            branches_qs = branches_qs.filter(id=user.branch_id)

        branch_breakdown = []
        for b in branches_qs:
            b_rooms = b.rooms.count()
            b_occ = b.rooms.filter(status=RoomStatus.OCCUPIED).count()
            b_rev = (
                Payment.objects.filter(invoice__branch=b).aggregate(total=Sum("amount"))["total"]
                or Decimal("0.00")
            )
            b_exp = b.expenses.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
            branch_breakdown.append(
                {
                    "id": b.id,
                    "name": b.name,
                    "code": b.code,
                    "city": b.city,
                    "total_rooms": b_rooms,
                    "occupied_rooms": b_occ,
                    "occupancy_rate": round((b_occ / b_rooms) * 100, 1) if b_rooms else 0.0,
                    "collected_revenue": float(b_rev),
                    "expenses": float(b_exp),
                    "net_profit": float(b_rev - b_exp),
                }
            )

        low_stock_items = list(
            stock_qs.filter(quantity__lte=F("reorder_level")).values(
                "id", "name", "sku", "quantity", "reorder_level", "unit", "branch__name"
            )[:10]
        )

        return Response(
            {
                "rooms": {
                    "total": total_rooms,
                    "occupied": occupied_rooms,
                    "available": available_rooms,
                    "cleaning": cleaning_rooms,
                    "maintenance": maintenance_rooms,
                    "occupancy_rate": occupancy_rate,
                },
                "reservations": {
                    "active": res_qs.filter(
                        status__in=[
                            ReservationStatus.CONFIRMED,
                            ReservationStatus.CHECKED_IN,
                        ]
                    ).count(),
                    "checked_in": res_qs.filter(status=ReservationStatus.CHECKED_IN).count(),
                    "today_check_ins": res_qs.filter(
                        check_in_date=today,
                        status__in=[ReservationStatus.PENDING, ReservationStatus.CONFIRMED],
                    ).count(),
                    "today_check_outs": res_qs.filter(
                        check_out_date=today, status=ReservationStatus.CHECKED_IN
                    ).count(),
                },
                "finance": {
                    "total_billed": float(total_billed),
                    "total_collected": float(total_collected),
                    "outstanding_balance": float(max(Decimal("0.00"), total_billed - total_collected)),
                    "restaurant_revenue": float(restaurant_revenue),
                    "total_expenses": float(total_expenses),
                    "net_profit": float(net_profit),
                },
                "alerts": {
                    "pending_housekeeping": hk_qs.exclude(
                        status=HousekeepingTask.Status.DONE
                    ).count(),
                    "low_stock_count": len(low_stock_items),
                    "low_stock_items": low_stock_items,
                },
                "branches": branch_breakdown,
            }
        )
