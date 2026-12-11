"""Root URL configuration for ZEMA Hotel Management System."""

from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/hotel/", include("apps.hotel.urls")),
    path("api/billing/", include("apps.billing.urls")),
    path("api/operations/", include("apps.operations.urls")),
    path("api/reports/", include("apps.reports.urls")),
]
