from django.contrib import admin
from .models import Branch, Guest, HotelProfile, Reservation, Room, RoomType

admin.site.register(HotelProfile)
admin.site.register(Branch)
admin.site.register(RoomType)
admin.site.register(Room)
admin.site.register(Guest)
admin.site.register(Reservation)
