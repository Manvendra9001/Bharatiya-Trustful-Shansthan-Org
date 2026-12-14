from django.conf import settings
from django.contrib import admin
from django.urls import include, path

admin.site.site_header = 'Bharatiya Trustful Sansthan Admin'
admin.site.site_title = 'BTS Admin'
admin.site.site_url = settings.FRONTEND_URL

urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/', include('api.urls')),
]
