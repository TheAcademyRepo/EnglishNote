from django.contrib.auth import get_user_model
from django.db.models import Q
from datetime import datetime, time, timedelta
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, generics

from app.roles import UserRole
from app.role_permissions import get_user_role

from app.models import (
    Subject,
    Topic,
    Note,
    Category,
)
from rest_framework.exceptions import PermissionDenied

from .models import AuditLog
from .audit_serializers import AuditLogSerializer
from publishing.models import ContentItem, ContentViewEvent

from engagement.models import (
    Like,
    Bookmark,
    Comment,
    Report,
    Share,
)

from community.models import Follow
from notifications.models import Notification

from .serializers import (
    DashboardUserSerializer,
    DashboardContentSerializer,
)

User = get_user_model()


class AuthorAnalyticsView(APIView):
    """Return real, timestamp-backed engagement activity for the signed-in author."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        role = get_user_role(request.user)
        if role not in [UserRole.AUTHOR, UserRole.ADMINISTRATOR, UserRole.SUPER_ADMINISTRATOR]:
            raise PermissionDenied("Author analytics are not available for this account role.")

        try:
            days = int(request.query_params.get("days", 30))
        except (TypeError, ValueError):
            return Response({"detail": "The days parameter must be an integer."}, status=400)

        if days not in [7, 30, 90, 365]:
            return Response({"detail": "Choose an analytics range of 7, 30, 90, or 365 days."}, status=400)

        today = timezone.localdate()
        start_date = today - timedelta(days=days - 1)
        start_at = timezone.make_aware(datetime.combine(start_date, time.min))
        content_ids = ContentItem.objects.filter(author=request.user).values("id")

        # View events are recorded from this release onward. Earlier views remain
        # included in the lifetime counter but cannot be assigned to historical days.
        event_sources = {
            "views": ContentViewEvent.objects.filter(content_id__in=content_ids, created_at__gte=start_at).values_list("created_at", flat=True),
            "likes": Like.objects.filter(content_id__in=content_ids, created_at__gte=start_at).values_list("created_at", flat=True),
            "comments": Comment.objects.filter(content_id__in=content_ids, created_at__gte=start_at).values_list("created_at", flat=True),
            "shares": Share.objects.filter(content_id__in=content_ids, created_at__gte=start_at).values_list("created_at", flat=True),
            "bookmarks": Bookmark.objects.filter(content_id__in=content_ids, created_at__gte=start_at).values_list("created_at", flat=True),
            "followers": Follow.objects.filter(following=request.user, created_at__gte=start_at).values_list("created_at", flat=True),
        }

        points = []
        for offset in range(days):
            day = start_date + timedelta(days=offset)
            points.append({"date": day.isoformat(), "views": 0, "likes": 0, "comments": 0, "shares": 0, "bookmarks": 0, "followers": 0})
        point_by_date = {point["date"]: point for point in points}

        totals = {}
        for metric, timestamps in event_sources.items():
            total = 0
            for timestamp in timestamps.iterator():
                event_day = timezone.localtime(timestamp).date().isoformat()
                if event_day in point_by_date:
                    point_by_date[event_day][metric] += 1
                    total += 1
            totals[metric] = total

        views_in_period = totals.get("views", 0)
        lifetime_views = sum(ContentItem.objects.filter(author=request.user).values_list("views", flat=True))
        first_tracked_view = ContentViewEvent.objects.filter(content__author=request.user).order_by("created_at").values_list("created_at", flat=True).first()
        totals["views_in_period"] = views_in_period
        totals["views"] = lifetime_views
        return Response({
            "range_days": days,
            "start_date": start_date.isoformat(),
            "end_date": today.isoformat(),
            "series": points,
            "totals": totals,
            "views_history_available": True,
            "views_history_start_date": timezone.localtime(first_tracked_view).date().isoformat() if first_tracked_view else None,
            "views_history_note": "Daily view events are recorded from this release onward. The lifetime views total also includes views counted before event tracking was introduced.",
        })


# =========================================
# DASHBOARD OVERVIEW
# =========================================

class DashboardOverviewView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get(self, request):

        user = request.user
        role = get_user_role(user)

        data = {
            "username": user.username,
            "role": role,
        }

        # =====================================
        # STUDENT DASHBOARD
        # =====================================

        if role == UserRole.STUDENT:

            data["statistics"] = {

                "bookmarks": Bookmark.objects.filter(
                    user=user
                ).count(),

                "comments": Comment.objects.filter(
                    user=user
                ).count(),

                "following": Follow.objects.filter(
                    follower=user
                ).count(),

                "followers": Follow.objects.filter(
                    following=user
                ).count(),

                "notifications": Notification.objects.filter(
                    recipient=user,
                    is_read=False
                ).count(),

            }

        # =====================================
        # CONTRIBUTOR DASHBOARD
        # =====================================

        elif role == UserRole.CONTRIBUTOR:

            content = ContentItem.objects.filter(
                author=user
            )

            data["statistics"] = {

                "total_content": content.count(),

                "drafts": content.filter(
                    status=ContentItem.Status.DRAFT
                ).count(),

                "submitted": content.filter(
                    status=ContentItem.Status.SUBMITTED
                ).count(),

                "in_review": content.filter(
                    status=ContentItem.Status.IN_REVIEW
                ).count(),

                "approved": content.filter(
                    status=ContentItem.Status.APPROVED
                ).count(),

                "rejected": content.filter(
                    status=ContentItem.Status.REJECTED
                ).count(),

                "published": content.filter(
                    status=ContentItem.Status.PUBLISHED
                ).count(),

            }

        # =====================================
        # AUTHOR DASHBOARD
        # =====================================

        elif role == UserRole.AUTHOR:

            content = ContentItem.objects.filter(
                author=user
            )

            data["statistics"] = {

                "total_content": content.count(),

                "published": content.filter(
                    status=ContentItem.Status.PUBLISHED
                ).count(),

                "drafts": content.filter(
                    status=ContentItem.Status.DRAFT
                ).count(),

                "submitted": content.filter(
                    status=ContentItem.Status.SUBMITTED
                ).count(),

                "rejected": content.filter(
                    status=ContentItem.Status.REJECTED
                ).count(),

                "total_views": sum(
                    content.values_list(
                        "views",
                        flat=True
                    )
                ),

                "followers": Follow.objects.filter(
                    following=user
                ).count(),

                "following": Follow.objects.filter(
                    follower=user
                ).count(),

                "comments_on_content": Comment.objects.filter(
                    content__author=user
                ).count(),

                "likes_on_content": Like.objects.filter(
                    content__author=user
                ).count(),

                "shares_on_content": Share.objects.filter(
                    content__author=user
                ).count(),

                "bookmarks_on_content": Bookmark.objects.filter(
                    content__author=user
                ).count(),

                "unresolved_reports": Report.objects.filter(
                    status="pending",
                    content__author=user
                ).count(),

            }

        # =====================================
        # EDITOR DASHBOARD
        # =====================================

        elif role == UserRole.EDITOR:

            data["statistics"] = {

                "subjects": Subject.objects.count(),

                "topics": Topic.objects.count(),

                "lessons": Note.objects.count(),

                "submitted_content": ContentItem.objects.filter(
                    status=ContentItem.Status.SUBMITTED
                ).count(),

                "content_in_review": ContentItem.objects.filter(
                    status=ContentItem.Status.IN_REVIEW
                ).count(),

                "comments": Comment.objects.count(),

                "pending_reports": Report.objects.filter(
                    status="pending"
                ).count(),

            }

        # =====================================
        # ADMINISTRATOR DASHBOARD
        # =====================================

        elif role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:

            content = ContentItem.objects.all()

            data["statistics"] = {

                "total_users": User.objects.count(),

                "active_users": User.objects.filter(
                    is_active=True
                ).count(),

                "total_subjects": Subject.objects.count(),

                "total_topics": Topic.objects.count(),

                "total_lessons": Note.objects.count(),

                "total_categories": Category.objects.count(),

                "total_content": content.count(),

                "published_content": content.filter(
                    status=ContentItem.Status.PUBLISHED
                ).count(),

                "pending_content": content.filter(
                    status__in=[
                        ContentItem.Status.SUBMITTED,
                        ContentItem.Status.IN_REVIEW,
                    ]
                ).count(),

                "pending_reports": Report.objects.filter(
                    status="pending"
                ).count(),

                "total_comments": Comment.objects.count(),

                "total_likes": Like.objects.count(),

            }

        else:

            return Response(
                {
                    "error": "No dashboard is configured for this role."
                },
                status=403
            )

        return Response(data)


# =========================================
# MY CONTENT MANAGEMENT
# =========================================

class MyDashboardContentView(generics.ListAPIView):

    serializer_class = DashboardContentSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        allowed_roles = [
            UserRole.CONTRIBUTOR,
            UserRole.AUTHOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]

        if role not in allowed_roles:
            return ContentItem.objects.none()

        return ContentItem.objects.filter(
            author=self.request.user
        ).order_by("-created_at")


# =========================================
# CONTENT REVIEW QUEUE
# =========================================

class ContentReviewQueueView(generics.ListAPIView):

    serializer_class = DashboardContentSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        allowed_roles = [
            UserRole.AUTHOR,
            UserRole.EDITOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]

        if role not in allowed_roles:
            return ContentItem.objects.none()

        return ContentItem.objects.filter(
            status__in=[
                ContentItem.Status.SUBMITTED,
                ContentItem.Status.IN_REVIEW,
            ]
        ).select_related(
            "author"
        ).order_by("created_at")


# =========================================
# ADMIN USER MANAGEMENT
# =========================================

class DashboardUserListView(generics.ListAPIView):

    serializer_class = DashboardUserSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        if role not in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:

            return User.objects.none()

        queryset = User.objects.all().order_by(
            "-date_joined"
        )

        search = self.request.query_params.get("q")

        if search:

            queryset = queryset.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
            )

        return queryset.distinct()


# =========================================
# ADMIN PLATFORM STATISTICS
# =========================================

class PlatformStatisticsView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get(self, request):

        role = get_user_role(request.user)

        if role not in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:

            return Response(
                {
                    "error": "You do not have permission."
                },
                status=403
            )

        content = ContentItem.objects.all()

        return Response({

            "users": {

                "total": User.objects.count(),

                "active": User.objects.filter(
                    is_active=True
                ).count(),

                "inactive": User.objects.filter(
                    is_active=False
                ).count(),

            },

            "content": {

                "total": content.count(),

                "published": content.filter(
                    status=ContentItem.Status.PUBLISHED
                ).count(),

                "drafts": content.filter(
                    status=ContentItem.Status.DRAFT
                ).count(),

                "pending": content.filter(
                    status__in=[
                        ContentItem.Status.SUBMITTED,
                        ContentItem.Status.IN_REVIEW,
                    ]
                ).count(),

                "rejected": content.filter(
                    status=ContentItem.Status.REJECTED
                ).count(),

            },

            "engagement": {

                "likes": Like.objects.count(),

                "comments": Comment.objects.count(),

                "bookmarks": Bookmark.objects.count(),

                "shares": Share.objects.count(),

            },

            "learning": {

                "subjects": Subject.objects.count(),

                "topics": Topic.objects.count(),

                "lessons": Note.objects.count(),

            },

        })

# =========================================
# ADMINISTRATIVE ACTIVITY LOGS
# =========================================

class AdminActivityLogView(generics.ListAPIView):

    serializer_class = AuditLogSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        if role not in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:

            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied(
                "You cannot access administrative activity logs."
            )

        queryset = AuditLog.objects.select_related(
            "actor"
        )

        action = self.request.query_params.get("action")

        if action:

            queryset = queryset.filter(
                action=action
            )

        return queryset

# =========================================
# ADMINISTRATIVE ACTIVITY LOGS
# =========================================

class AuditLogListView(generics.ListAPIView):

    serializer_class = AuditLogSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        if role not in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:

            raise PermissionDenied(
                "You cannot access administrative activity logs."
            )

        queryset = AuditLog.objects.select_related(
            "actor"
        )

        action = self.request.query_params.get("action")

        if action:
            queryset = queryset.filter(
                action=action
            )

        actor_id = self.request.query_params.get("actor")

        if actor_id:
            queryset = queryset.filter(
                actor_id=actor_id
            )

        return queryset.order_by("-created_at")