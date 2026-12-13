import uuid

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.shortcuts import get_object_or_404

from django_filters.rest_framework import DjangoFilterBackend

from rest_framework import generics
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .filters import PostFilter
from .legacy_permissions import (
    LegacyPostPermission,
    LegacyNotePermission,
    LegacyDailyPostPermission,
)


from .models import (
    Post,
    Category,
    Comment,
    PostLike,
    Note,
    Dailypost,
    Subject,
    Topic,
    NoteProgress,
    NoteReadingHistory,
    PostBookmark,
)

from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAuthenticatedOrReadOnly,
)

from rest_framework.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.utils import timezone


from .pagination import PostPagination
from .serializers import (
    PostSerializer,
    CategorySerializer,
    TopicSerializer,
    CommentSerializer,
    SubjectSerializer,
    NoteSerializer,
    DailypostSerializer,
    RegisterSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
    NoteProgressSerializer,
    NoteReadingHistorySerializer,
    VerifyEmailSerializer,
    ResendVerificationSerializer,
)
from .taxonomy_permissions import (
    SubjectPermission,
    TopicPermission,
    CategoryPermission,
)


# ==========================================================
# AUTHENTICATION
# ==========================================================

class LoginSerializer(TokenObtainPairSerializer):

    @classmethod
    def get_token(cls, user):

        token = super().get_token(user)

        token["username"] = user.username
        token["email"] = user.email

        return token

    def validate(self, attrs):

        data = super().validate(attrs)

        data["user"] = {
            "id": self.user.id,
            "username": self.user.username,
            "email": self.user.email,
            "email_verified": self.user.email_verified,
        }

        return data


class LoginView(TokenObtainPairView):

    serializer_class = LoginSerializer

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_login"


class RegisterView(generics.CreateAPIView):

    serializer_class = RegisterSerializer

    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_register"

    def perform_create(self, serializer):

        user = serializer.save()

        frontend_url = getattr(
            settings,
            "FRONTEND_URL",
            "http://localhost:5173"
        ).rstrip("/")

        token = default_token_generator.make_token(user)

        verification_link = (
            f"{frontend_url}/verify-email/"
            f"?user_id={user.id}&token={token}"
        )

        send_mail(
            subject="Verify your EnglishNote account",
            message=(
                f"Welcome to EnglishNote!\n\n"
                f"Please verify your email by opening this link:\n\n"
                f"{verification_link}\n\n"
                f"If you did not create this account, "
                f"you can ignore this email."
            ),
            from_email=None,
            recipient_list=[user.email],
            fail_silently=False,
        )


class MeView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "email_verified": request.user.email_verified,
        })


class LogoutView(APIView):

    def post(self, request):

        refresh_token = request.data.get("refresh")

        if not refresh_token:

            return Response(
                {"detail": "Refresh token is required."},
                status=400
            )

        try:

            token = RefreshToken(refresh_token)
            token.blacklist()

            return Response(
                {"detail": "Successfully logged out."},
                status=200
            )

        except Exception:

            return Response(
                {"detail": "Invalid refresh token."},
                status=400
            )


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "detail": "Password changed successfully."
        })


class ForgotPasswordView(APIView):

    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_forgot_password"

    def post(self, request):

        serializer = ForgotPasswordSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]

        User = get_user_model()

        user = User.objects.filter(
            email__iexact=email
        ).first()

        if user:

            frontend_url = getattr(
                settings,
                "FRONTEND_URL",
                "http://localhost:5173"
            ).rstrip("/")

            token = default_token_generator.make_token(user)

            reset_link = (
                f"{frontend_url}/reset-password/"
                f"?user_id={user.id}&token={token}"
            )

            send_mail(
                subject="Reset your EnglishNote password",
                message=(
                    f"Hello {user.username},\n\n"
                    f"We received a request to reset your "
                    f"EnglishNote password.\n\n"
                    f"Reset your password here:\n\n"
                    f"{reset_link}\n\n"
                    f"If you did not request this, "
                    f"you can ignore this email."
                ),
                from_email=None,
                recipient_list=[user.email],
                fail_silently=False,
            )

        return Response({
            "detail": (
                "If an account with that email exists, "
                "reset instructions have been sent."
            )
        })


class ResetPasswordView(APIView):

    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_reset_password"

    def post(self, request):

        serializer = ResetPasswordSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "detail": "Password has been reset successfully."
        })


class VerifyEmailView(APIView):

    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_verify_email"

    def post(self, request):

        serializer = VerifyEmailSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "detail": "Email verified successfully."
        })


class ResendVerificationEmailView(APIView):

    permission_classes = [AllowAny]

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_resend_verification"

    def post(self, request):

        serializer = ResendVerificationSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]

        User = get_user_model()

        user = User.objects.filter(
            email__iexact=email
        ).first()

        if user and not user.email_verified:

            frontend_url = getattr(
                settings,
                "FRONTEND_URL",
                "http://localhost:5173"
            ).rstrip("/")

            token = default_token_generator.make_token(user)

            verification_link = (
                f"{frontend_url}/verify-email/"
                f"?user_id={user.id}&token={token}"
            )

            send_mail(
                subject="Verify your EnglishNote account",
                message=(
                    f"Hello {user.username},\n\n"
                    f"Please verify your EnglishNote account "
                    f"by opening this link:\n\n"
                    f"{verification_link}\n\n"
                    f"If you did not create this account, "
                    f"you can ignore this email."
                ),
                from_email=None,
                recipient_list=[user.email],
                fail_silently=False,
            )

        return Response({
            "detail": (
                "If an unverified account with that email exists, "
                "a verification email has been sent."
            )
        })


# ==========================================================
# SUBJECT MANAGEMENT
# ==========================================================

class SubjectList(generics.ListCreateAPIView):

    serializer_class = SubjectSerializer

    permission_classes = [SubjectPermission]

    queryset = Subject.objects.all().order_by("title")

    filter_backends = [
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "title",
    ]

    ordering_fields = [
        "title",
    ]

    ordering = [
        "title",
    ]


class SubjectDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = SubjectSerializer

    permission_classes = [SubjectPermission]

    queryset = Subject.objects.all()

    lookup_field = "slug"


# ==========================================================
# TOPIC MANAGEMENT
# ==========================================================

class TopicListView(generics.ListCreateAPIView):

    serializer_class = TopicSerializer

    permission_classes = [TopicPermission]

    def get_queryset(self):

        queryset = Topic.objects.select_related(
            "subject"
        ).all().order_by("name")

        subject = self.request.query_params.get("subject")

        if subject:

            queryset = queryset.filter(
                subject_id=subject
            )

        return queryset

    filter_backends = [
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "name",
        "subject__title",
    ]

    ordering_fields = [
        "name",
    ]

    ordering = [
        "name",
    ]


class TopicDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = TopicSerializer

    permission_classes = [TopicPermission]

    queryset = Topic.objects.select_related(
        "subject"
    ).all()

    lookup_field = "slug"


# ==========================================================
# CATEGORY MANAGEMENT
# ==========================================================

class CategoryList(generics.ListCreateAPIView):

    serializer_class = CategorySerializer

    permission_classes = [CategoryPermission]

    queryset = Category.objects.all().order_by("name")

    filter_backends = [
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "name",
    ]

    ordering_fields = [
        "name",
    ]

    ordering = [
        "name",
    ]


class CategoryDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = CategorySerializer

    permission_classes = [CategoryPermission]

    queryset = Category.objects.all()

    lookup_field = "slug"


# ==========================================================
# NOTE MANAGEMENT
# ==========================================================

class NoteList(generics.ListCreateAPIView):

    serializer_class = NoteSerializer

    permission_classes = [
        LegacyNotePermission
    ]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "title",
        "content",
        "topic__name",
        "topic__subject__title",
    ]

    ordering_fields = [
        "title",
        "order",
        "created_at",
    ]

    ordering = [
        "topic_id",
        "order",
        "created_at",
    ]

    def get_queryset(self):

        queryset = Note.objects.select_related(
            "topic",
            "topic__subject",
            "author"
        ).all()

        topic = self.request.query_params.get("topic")

        if topic:
            queryset = queryset.filter(
                topic_id=topic
            )

        return queryset

    def perform_create(self, serializer):

        serializer.save(
            author=self.request.user
        )

class NoteDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = NoteSerializer

    permission_classes = [LegacyNotePermission]

    lookup_field = "slug"

    def get_queryset(self):

        return Note.objects.select_related(
            "topic",
            "topic__subject",
            "author"
        ).all()


# ==========================================================
# DAILY POST MANAGEMENT
# ==========================================================

class DailypostList(generics.ListCreateAPIView):

    serializer_class = DailypostSerializer

    permission_classes = [LegacyDailyPostPermission]

    def get_queryset(self):

        return Dailypost.objects.select_related(
            "author"
        ).all()

    def perform_create(self, serializer):

        serializer.save(
            author=self.request.user
        )


class DailypostDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = DailypostSerializer

    permission_classes = [LegacyDailyPostPermission]

    lookup_field = "slug"

    def get_queryset(self):

        return Dailypost.objects.select_related(
            "author"
        ).all()


# ==========================================================
# POST MANAGEMENT
# ==========================================================

class PostListCreateView(generics.ListCreateAPIView):

    serializer_class = PostSerializer

    permission_classes = [LegacyPostPermission]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_class = PostFilter

    search_fields = [
        "title",
        "content",
        "category__name",
    ]

    ordering_fields = [
        "created_at",
        "title",
    ]

    ordering = [
        "-created_at"
    ]

    pagination_class = PostPagination

    def get_queryset(self):

        return Post.objects.select_related(
            "category",
            "author"
        ).all()

    def perform_create(self, serializer):

        serializer.save(
            author=self.request.user
        )


class PostDetail(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = PostSerializer

    permission_classes = [LegacyPostPermission]

    lookup_field = "slug"

    def get_queryset(self):

        return Post.objects.select_related(
            "category",
            "author"
        ).all()


# ==========================================================
# POST LIKES
# ==========================================================

# ==========================================================
# POST VIEWS
# ==========================================================

class PostViewRecordView(APIView):
    """Record an article view when the frontend opens a post."""

    permission_classes = [AllowAny]

    def post(self, request, slug):
        post = get_object_or_404(Post, slug=slug)

        # Increment in the database to avoid lost updates under concurrency.
        Post.objects.filter(pk=post.pk).update(views=F("views") + 1)
        post.refresh_from_db(fields=["views"])

        return Response({"views": post.views})


class PostLikeView(APIView):

    permission_classes = [AllowAny]

    def post(self, request, slug):

        post = get_object_or_404(
            Post,
            slug=slug
        )

        # Logged-in user
        if request.user.is_authenticated:

            like = PostLike.objects.filter(
                post=post,
                user=request.user
            ).first()

            if like:

                like.delete()

                post.likes = max(
                    0,
                    post.likes - 1
                )

                post.save(
                    update_fields=["likes"]
                )

                return Response({
                    "liked": False,
                    "likes": post.likes
                })

            PostLike.objects.create(
                post=post,
                user=request.user
            )

            post.likes += 1

            post.save(
                update_fields=["likes"]
            )

            return Response({
                "liked": True,
                "likes": post.likes
            })

        # Anonymous visitor
        visitor_id = request.COOKIES.get("visitor_id")

        if not visitor_id:

            visitor_id = str(uuid.uuid4())

        like = PostLike.objects.filter(
            post=post,
            visitor_id=visitor_id
        ).first()

        if like:

            like.delete()

            post.likes = max(
                0,
                post.likes - 1
            )

            post.save(
                update_fields=["likes"]
            )

            response = Response({
                "liked": False,
                "likes": post.likes
            })

        else:

            PostLike.objects.create(
                post=post,
                visitor_id=visitor_id
            )

            post.likes += 1

            post.save(
                update_fields=["likes"]
            )

            response = Response({
                "liked": True,
                "likes": post.likes
            })

        response.set_cookie(
            "visitor_id",
            visitor_id,
            max_age=60 * 60 * 24 * 365,
            httponly=True,
            samesite="Lax",
            secure=not settings.DEBUG,
        )

        return response


# ==========================================================
# COMMENTS
# ==========================================================

class CommentListCreate(generics.ListCreateAPIView):

    serializer_class = CommentSerializer

    permission_classes = [
        IsAuthenticatedOrReadOnly
    ]

    def get_queryset(self):

        slug = self.kwargs["slug"]

        post = get_object_or_404(
            Post,
            slug=slug
        )

        return Comment.objects.filter(
            post=post,
            parent__isnull=True
        ).select_related(
            "user"
        ).order_by("-created_at")

    def perform_create(self, serializer):

        post = get_object_or_404(
            Post,
            slug=self.kwargs["slug"]
        )

        user = self.request.user

        parent = serializer.validated_data.get("parent")

        if parent and parent.post_id != post.id:
            raise ValidationError({
                "parent": "This comment does not belong to this post."
            })

        display_name = user.username

        try:
            profile = user.community_profile

            if profile.display_name:
                display_name = profile.display_name

        except Exception:
            pass

        serializer.save(
            post=post,
            user=user,
            name=display_name,
            email=""
        )
        
        
class PostBookmarkView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request, slug):

        post = get_object_or_404(
            Post,
            slug=slug
        )

        bookmark = PostBookmark.objects.filter(
            user=request.user,
            post=post
        ).first()

        if bookmark:

            bookmark.delete()

            return Response({
                "bookmarked": False,
                "message": "Bookmark removed."
            })

        PostBookmark.objects.create(
            user=request.user,
            post=post
        )

        return Response({
            "bookmarked": True,
            "message": "Post bookmarked successfully."
        })
# ==========================================
# LEARNING: OPEN LESSON
# ==========================================

class OpenNoteView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request, slug):

        note = get_object_or_404(
            Note,
            slug=slug
        )

        with transaction.atomic():

            history, created = (
                NoteReadingHistory.objects.get_or_create(
                    user=request.user,
                    note=note,
                )
            )

            if not created:

                NoteReadingHistory.objects.filter(
                    pk=history.pk
                ).update(
                    read_count=F("read_count") + 1,
                    last_read_at=timezone.now()
                )

                history.refresh_from_db()

        return Response({
            "message": "Reading activity recorded.",
            "read_count": history.read_count,
            "last_read_at": history.last_read_at,
        })


# ==========================================
# LEARNING: GET AND UPDATE LESSON PROGRESS
# ==========================================

class NoteProgressView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get_note(self, slug):

        return get_object_or_404(
            Note,
            slug=slug
        )

    def get(self, request, slug):

        note = self.get_note(slug)

        progress = NoteProgress.objects.filter(
            user=request.user,
            note=note
        ).first()

        if not progress:

            return Response({
                "progress_percent": 0,
                "last_position": 0,
                "completed": False,
                "completed_at": None,
            })

        serializer = NoteProgressSerializer(
            progress
        )

        return Response(serializer.data)

    def post(self, request, slug):

        note = self.get_note(slug)

        serializer = NoteProgressSerializer(
            data=request.data,
            partial=True
        )

        serializer.is_valid(
            raise_exception=True
        )

        validated = serializer.validated_data

        with transaction.atomic():

            progress, created = (
                NoteProgress.objects.get_or_create(
                    user=request.user,
                    note=note,
                )
            )

            if "progress_percent" in validated:

                progress.progress_percent = (
                    validated["progress_percent"]
                )

            if "last_position" in validated:

                progress.last_position = (
                    validated["last_position"]
                )

            if validated.get("completed") is True:

                progress.completed = True

                progress.progress_percent = 100

                progress.completed_at = timezone.now()

            elif validated.get("completed") is False:

                progress.completed = False

                progress.completed_at = None

            elif progress.progress_percent >= 100:

                progress.completed = True

                if not progress.completed_at:

                    progress.completed_at = timezone.now()

            progress.save()

        return Response(
            NoteProgressSerializer(progress).data
        )


# ==========================================
# STUDENT: MY LEARNING PROGRESS
# ==========================================

class MyLearningProgressView(
    generics.ListAPIView
):

    serializer_class = NoteProgressSerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return NoteProgress.objects.filter(
            user=self.request.user
        ).select_related(
            "note",
            "note__topic",
            "note__topic__subject"
        ).order_by(
            "-updated_at"
        )


# ==========================================
# STUDENT: READING HISTORY
# ==========================================

class MyReadingHistoryView(
    generics.ListAPIView
):

    serializer_class = NoteReadingHistorySerializer

    permission_classes = [
        IsAuthenticated
    ]

    def get_queryset(self):

        return NoteReadingHistory.objects.filter(
            user=self.request.user
        ).select_related(
            "note",
            "note__topic",
            "note__topic__subject"
        ).order_by(
            "-last_read_at"
        )