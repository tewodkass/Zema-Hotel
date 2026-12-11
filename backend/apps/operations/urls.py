from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    ExpenseViewSet,
    HousekeepingTaskViewSet,
    InventoryItemViewSet,
    MenuItemViewSet,
    RestaurantOrderViewSet,
)

router = DefaultRouter()
router.register("housekeeping", HousekeepingTaskViewSet, basename="housekeeping")
router.register("menu", MenuItemViewSet, basename="menu-item")
router.register("restaurant-orders", RestaurantOrderViewSet, basename="restaurant-order")
router.register("inventory", InventoryItemViewSet, basename="inventory")
router.register("expenses", ExpenseViewSet, basename="expense")

urlpatterns = [
    path("", include(router.urls)),
]
