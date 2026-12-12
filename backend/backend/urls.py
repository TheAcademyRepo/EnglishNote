from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.views.static import serve


urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/", include("app.urls")),
    path("api/academy/", include("academy.urls")),
    path("ckeditor5/", include("django_ckeditor_5.urls")),
    path("api/security/", include("security.urls")),
    path("api/publishing/", include("publishing.urls")),
    path("api/engagement/", include("engagement.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/discovery/", include("discovery.urls")),
    path("api/community/", include("community.urls")),
    path("api/dashboard/", include("dashboards.urls")),
    path("api/auth/", include("account_security.urls")),
    
    # Serve uploaded media files from Railway's persistent volume.
    re_path(
        r"^media/(?P<path>.*)$",
        serve,
        {"document_root": settings.MEDIA_ROOT},
    ),
]