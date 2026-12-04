"""
URL configuration for backend project.
"""

from django.contrib import admin
from django.urls import path, include

from django.conf import settings
from django.conf.urls.static import static


urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/", include("app.urls")),

    path("ckeditor5/", include("django_ckeditor_5.urls")),

    path("api/security/", include("security.urls")),

    path("api/publishing/", include("publishing.urls")),

    path("api/engagement/", include("engagement.urls")),

    path("api/notifications/", include("notifications.urls")),

    path("api/discovery/", include("discovery.urls")),

    path("api/community/", include("community.urls")),

    path("api/dashboard/", include("dashboards.urls")),

    path("api/auth/", include("account_security.urls")),
]


# Serve media files from persistent storage.
urlpatterns += static(
    settings.MEDIA_URL,
    document_root=settings.MEDIA_ROOT
)