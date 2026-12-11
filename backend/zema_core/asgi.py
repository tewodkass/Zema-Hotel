"""ASGI config for zema_core project."""
import os
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "zema_core.settings")
application = get_asgi_application()
