from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404

from rest_framework import (
    generics,
    permissions,
    status,
)

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination

from publishing.models import ContentItem

from notifications.models import Notification

from .models import CommunityProfile, Follow
from .serializers import (
    CommunityProfileSerializer,
    UserSummarySerializer,
    PeopleDirectorySerializer,
)

User = get_user_model()


class MyProfileView(generics.RetrieveUpdateAPIView):

    serializer_class = CommunityProfileSerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_object(self):

        assignment = getattr(self.request.user, "role_assignment", None)
        if not assignment or assignment.role == "student":
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Student profiles are managed separately.")

        profile, created = CommunityProfile.objects.get_or_create(user=self.request.user)
        return profile


class PublicProfileView(generics.RetrieveAPIView):

    serializer_class = CommunityProfileSerializer

    permission_classes = [
        permissions.AllowAny
    ]

    lookup_field = "username"

    def get_object(self):

        user = get_object_or_404(
            User,
            username=self.kwargs["username"]
        )

        assignment = getattr(user, "role_assignment", None)
        if not assignment or assignment.role not in CREATOR_ROLES:
            from rest_framework.exceptions import NotFound
            raise NotFound("This profile is not available.")
        profile, created = CommunityProfile.objects.get_or_create(user=user)
        return profile


CREATOR_ROLES = (
    "contributor",
    "author",
    "editor",
    "administrator",
    "super_administrator",
)


class PeopleDirectoryPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 48


class PeopleDirectoryView(generics.ListAPIView):
    """Public directory containing active non-student creator/staff accounts."""
    serializer_class = PeopleDirectorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = PeopleDirectoryPagination

    def get_queryset(self):
        queryset = User.objects.filter(
            is_active=True,
            role_assignment__role__in=CREATOR_ROLES,
        ).select_related(
            "role_assignment", "community_profile"
        ).annotate(
            directory_followers_count=Count("follower_relationships", distinct=True)
        )

        search = self.request.query_params.get("q", "").strip()
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(community_profile__display_name__icontains=search)
                | Q(community_profile__bio__icontains=search)
            )

        role = self.request.query_params.get("role", "").strip()
        if role in CREATOR_ROLES:
            queryset = queryset.filter(role_assignment__role=role)

        ordering = self.request.query_params.get("ordering", "newest")
        if ordering == "most_followed":
            queryset = queryset.order_by("-directory_followers_count", "username")
        elif ordering == "alphabetical":
            queryset = queryset.order_by("first_name", "last_name", "username")
        else:
            queryset = queryset.order_by("-date_joined", "-id")

        return queryset


class FollowToggleView(APIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def post(self, request, username):

        target = get_object_or_404(
            User,
            username=username
        )

        if target.pk == request.user.pk:

            return Response(
                {"error": "You cannot follow yourself."},
                status=status.HTTP_400_BAD_REQUEST
            )

        target_assignment = getattr(target, "role_assignment", None)
        if not target_assignment or target_assignment.role not in CREATOR_ROLES:
            return Response(
                {"error": "This member is not available in the creator directory."},
                status=status.HTTP_404_NOT_FOUND
            )

        with transaction.atomic():

            follow, created = Follow.objects.get_or_create(
                follower=request.user,
                following=target
            )

            if created:

                Notification.objects.create(
                    recipient=target,
                    actor=request.user,
                    notification_type=Notification.NotificationType.FOLLOW,
                    message=f"{request.user.username} started following you."
                )

                return Response({
                    "message": "You are now following this user.",
                    "is_following": True,
                })

            follow.delete()

            return Response({
                "message": "You unfollowed this user.",
                "is_following": False,
            })


class FollowersListView(generics.ListAPIView):

    serializer_class = UserSummarySerializer

    permission_classes = [
        permissions.AllowAny
    ]

    def get_queryset(self):

        user = get_object_or_404(
            User,
            username=self.kwargs["username"]
        )

        return User.objects.filter(
            following_relationships__following=user
        ).select_related(
            "community_profile"
        ).order_by(
            "-following_relationships__created_at"
        )


class FollowingListView(generics.ListAPIView):

    serializer_class = UserSummarySerializer

    permission_classes = [
        permissions.AllowAny
    ]

    def get_queryset(self):

        user = get_object_or_404(
            User,
            username=self.kwargs["username"]
        )

        return User.objects.filter(
            follower_relationships__follower=user
        ).select_related(
            "community_profile"
        ).order_by(
            "-follower_relationships__created_at"
        )


class AuthorContentView(generics.ListAPIView):

    permission_classes = [
        permissions.AllowAny
    ]

    def get_queryset(self):

        user = get_object_or_404(
            User,
            username=self.kwargs["username"],
            role_assignment__role__in=CREATOR_ROLES,
        )

        return ContentItem.objects.filter(
            author=user,
            status=ContentItem.Status.PUBLISHED
        ).select_related(
            "author",
            "category",
            "topic"
        ).order_by(
            "-published_at"
        )

    def get_serializer_class(self):

        from discovery.serializers import DiscoveryContentSerializer

        return DiscoveryContentSerializer


class AuthorStatisticsView(APIView):

    permission_classes = [
        permissions.AllowAny
    ]

    def get(self, request, username):

        author = get_object_or_404(
            User,
            username=username,
            role_assignment__role__in=CREATOR_ROLES,
        )

        published = ContentItem.objects.filter(
            author=author,
            status=ContentItem.Status.PUBLISHED
        )

        followers = Follow.objects.filter(
            following=author
        ).count()

        following = Follow.objects.filter(
            follower=author
        ).count()

        return Response({

            "username": author.username,

            "followers": followers,

            "following": following,

            "published_content": published.count(),

            "total_views": sum(
                published.values_list("views", flat=True)
            ),

            "content_by_type": {
                "blogs": published.filter(
                    content_type="blog"
                ).count(),

                "posts": published.filter(
                    content_type="post"
                ).count(),

                "notes": published.filter(
                    content_type="note"
                ).count(),

                "daily_posts": published.filter(
                    content_type="daily"
                ).count(),
            },

        })


class SuggestedAuthorsView(generics.ListAPIView):

    serializer_class = UserSummarySerializer

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_queryset(self):

        user = self.request.user

        already_following = Follow.objects.filter(
            follower=user
        ).values_list(
            "following_id",
            flat=True
        )

        return User.objects.filter(
            content_items__status=ContentItem.Status.PUBLISHED
        ).exclude(
            id=user.id
        ).exclude(
            id__in=already_following
        ).annotate(
            published_count=Count(
                "content_items",
                filter=Q(
                    content_items__status=ContentItem.Status.PUBLISHED
                ),
                distinct=True
            )
        ).order_by(
            "-published_count"
        ).distinct()


class PersonalizedFeedView(generics.ListAPIView):

    permission_classes = [
        permissions.IsAuthenticated
    ]

    def get_serializer_class(self):

        from discovery.serializers import DiscoveryContentSerializer

        return DiscoveryContentSerializer

    def get_queryset(self):

        user = self.request.user

        followed_users = Follow.objects.filter(
            follower=user
        ).values_list(
            "following_id",
            flat=True
        )

        return ContentItem.objects.filter(
            Q(author=user) | Q(author_id__in=followed_users),
            status=ContentItem.Status.PUBLISHED
        ).select_related(
            "author",
            "category",
            "topic"
        ).order_by(
            "-published_at"
        ).distinct()