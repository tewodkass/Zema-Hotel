from django.contrib import admin
from .models import Expense, HousekeepingTask, InventoryItem, MenuItem, RestaurantOrder, RestaurantOrderItem

admin.site.register(HousekeepingTask)
admin.site.register(MenuItem)
admin.site.register(RestaurantOrder)
admin.site.register(RestaurantOrderItem)
admin.site.register(InventoryItem)
admin.site.register(Expense)
