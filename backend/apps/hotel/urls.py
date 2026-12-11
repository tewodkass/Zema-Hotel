from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    BranchViewSet,
    GuestViewSet,
    HotelProfileView,
    PortalBookView,
    PortalCancelBookingView,
    PortalMyBookingsView,
    PortalSearchView,
    ReservationViewSet,
    RoomTypeViewSet,
    RoomViewSet,
)

router = DefaultRouter()
router.register("branches", BranchViewSet, basename="branch")
router.register("room-types", RoomTypeViewSet, basename="room-type")
router.register("rooms", RoomViewSet, basename="room")
router.register("guests", GuestViewSet, basename="guest")
router.register("reservations", ReservationViewSet, basename="reservation")

urlpatterns = [
    path("profile/", HotelProfileView.as_view(), name="hotel-profile"),
    path("portal/search/", PortalSearchView.as_view(), name="portal-search"),
    path("portal/book/", PortalBookView.as_view(), name="portal-book"),
    path("portal/bookings/", PortalMyBookingsView.as_view(), name="portal-bookings"),
    path("portal/bookings/<int:pk>/cancel/", PortalCancelBookingView.as_view(), name="portal-cancel"),
    path("", include(router.urls)),
]
