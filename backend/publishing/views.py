from django.db import transaction
from django.db.models import F
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError

from app.roles import UserRole
from app.role_permissions import get_user_role

from .models import ContentItem, ContentReview, ContentVersion, ContentViewEvent
from .serializers import (
    ContentItemSerializer,
    ContentReviewSerializer,
    ContentVersionSerializer,
)

from dashboards.utils import record_activity
from dashboards.models import AuditLog

def can_manage_all_content(role):
    return role in [
        UserRole.EDITOR,
        UserRole.ADMINISTRATOR,
        UserRole.SUPER_ADMINISTRATOR,
    ]


def can_publish(role):
    return role in [
        UserRole.AUTHOR,
        UserRole.ADMINISTRATOR,
        UserRole.SUPER_ADMINISTRATOR,
    ]


class ContentListCreateView(generics.ListCreateAPIView):

    serializer_class = ContentItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user
        role = get_user_role(user)

        queryset = ContentItem.objects.select_related(
            "author",
            "category",
            "topic",
            "reviewer",
        )

        if can_manage_all_content(role):
            pass
        else:
            queryset = queryset.filter(author=user)

        status_filter = self.request.query_params.get("status")
        content_type = self.request.query_params.get("type")

        if status_filter:
            queryset = queryset.filter(status=status_filter)

        if content_type:
            queryset = queryset.filter(content_type=content_type)

        return queryset

    def perform_create(self, serializer):

        role = get_user_role(self.request.user)

        if role not in [
            UserRole.CONTRIBUTOR,
            UserRole.AUTHOR,
            UserRole.EDITOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:
            raise PermissionDenied(
                "You are not permitted to create content."
            )

        content_type = serializer.validated_data["content_type"]
        save_as_draft = serializer.validated_data.pop("save_as_draft", False)

        if content_type == ContentItem.ContentType.DAILY and not can_publish(role):
            raise PermissionDenied(
                "Only Authors and Administrators can create daily posts."
            )

        if can_publish(role) and not save_as_draft:
            serializer.save(
                author=self.request.user,
                status=ContentItem.Status.PUBLISHED,
                published_at=timezone.now(),
            )
        else:
            serializer.save(
                author=self.request.user,
                status=ContentItem.Status.DRAFT,
                published_at=None,
            )


class PublicContentListView(generics.ListAPIView):

    serializer_class = ContentItemSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):

        queryset = ContentItem.objects.filter(
            status=ContentItem.Status.PUBLISHED,
            published_at__isnull=False,
            published_at__lte=timezone.now(),
        ).select_related(
            "author",
            "category",
            "topic",
        )

        content_type = self.request.query_params.get("type")
        search = self.request.query_params.get("search")
        category = self.request.query_params.get("category")
        topic = self.request.query_params.get("topic")

        if content_type:
            queryset = queryset.filter(content_type=content_type)

        if search:
            from django.db.models import Q

            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(excerpt__icontains=search)
                | Q(body__icontains=search)
            )

        if category:
            queryset = queryset.filter(category__slug=category)

        if topic:
            queryset = queryset.filter(topic__slug=topic)

        return queryset.distinct()

class ContentDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ContentItemSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "slug"

    def get_queryset(self):

        queryset = ContentItem.objects.select_related(
            "author",
            "category",
            "topic",
            "reviewer",
        )

        role = get_user_role(self.request.user)

        if role in [
            UserRole.EDITOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:
            return queryset

        return queryset.filter(
            author=self.request.user
        )

    def perform_update(self, serializer):

        content = self.get_object()

        role = get_user_role(self.request.user)

        can_edit_others = role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]

        if (
            content.author_id != self.request.user.id
            and not can_edit_others
        ):
            raise PermissionDenied(
                "You cannot edit another user's content."
            )

        if content.status == ContentItem.Status.PUBLISHED:

            ContentVersion.objects.create(
                content=content,
                title=content.title,
                body=content.body,
                edited_by=self.request.user,
            )

        # Editing your own published work should not silently unpublish it.
        # Keep its publication state; draft/revision content keeps its current state.
        if content.status == ContentItem.Status.PUBLISHED and content.author_id == self.request.user.id:
            serializer.save(
                status=ContentItem.Status.PUBLISHED,
                published_at=content.published_at or timezone.now(),
                reviewer=content.reviewer,
            )
        else:
            serializer.save(
                status=content.status,
                published_at=content.published_at,
                reviewer=content.reviewer,
            )

    def perform_destroy(self, instance):

        role = get_user_role(self.request.user)

        can_delete_others = role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]

        if (
            instance.author_id != self.request.user.id
            and not can_delete_others
        ):
            raise PermissionDenied(
                "You cannot delete another user's content."
            )

        instance.delete()

class SubmitContentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        role = get_user_role(request.user)

        if role != UserRole.CONTRIBUTOR:
            raise PermissionDenied(
                "Only Contributors can submit content for editorial review."
            )

        content = ContentItem.objects.filter(
            pk=pk,
            author=request.user,
        ).first()

        if not content:
            raise NotFound("Content not found.")

        allowed_statuses = [
            ContentItem.Status.DRAFT,
            ContentItem.Status.REVISION,
            ContentItem.Status.REJECTED,
        ]

        if content.status not in allowed_statuses:

            return Response(
                {
                    "detail": (
                        "This content cannot be submitted "
                        "in its current state."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        content.status = ContentItem.Status.SUBMITTED
        content.review_notes = ""
        content.rejection_reason = ""
        content.reviewer = None

        content.save(
            update_fields=[
                "status",
                "review_notes",
                "rejection_reason",
                "reviewer",
                "updated_at",
            ]
        )

        return Response({
            "detail": "Your content has been submitted for editorial review.",
            "status": content.status,
        })


class ReviewContentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        role = get_user_role(request.user)

        allowed_roles = [
            UserRole.EDITOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]

        if role not in allowed_roles:
            raise PermissionDenied(
                "You are not authorized to review content."
            )

        with transaction.atomic():

            content = ContentItem.objects.select_for_update().filter(
                pk=pk
            ).first()

            if not content:
                raise NotFound("Content not found.")

            if content.author_id == request.user.id:
                raise PermissionDenied(
                    "You cannot review your own content."
                )

            allowed_statuses = [
                ContentItem.Status.SUBMITTED,
                ContentItem.Status.IN_REVIEW,
            ]

            if content.status not in allowed_statuses:

                return Response(
                    {
                        "detail": "This content is not awaiting review."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            decision = request.data.get("decision")

            feedback = request.data.get("feedback", "")

            if not isinstance(feedback, str):
                raise ValidationError({
                    "feedback": "Feedback must be text."
                })

            feedback = feedback.strip()

            valid_decisions = [
                ContentReview.Decision.APPROVED,
                ContentReview.Decision.REJECTED,
                ContentReview.Decision.REVISION,
            ]

            if decision not in valid_decisions:
                raise ValidationError({
                    "decision": "Invalid review decision."
                })

            if (
                decision in [
                    ContentReview.Decision.REJECTED,
                    ContentReview.Decision.REVISION,
                ]
                and not feedback
            ):
                raise ValidationError({
                    "feedback": (
                        "Feedback is required when rejecting "
                        "content or requesting revisions."
                    )
                })

            ContentReview.objects.create(
                content=content,
                reviewer=request.user,
                decision=decision,
                feedback=feedback,
            )

            content.reviewer = request.user

            if decision == ContentReview.Decision.APPROVED:

                if role == UserRole.EDITOR:

                    # Editor approval is a recommendation.
                    # Final approval remains with administrators.

                    content.status = ContentItem.Status.IN_REVIEW
                    content.review_notes = feedback

                else:

                    # Administrator gives final approval.

                    content.status = ContentItem.Status.APPROVED
                    content.review_notes = feedback

            elif decision == ContentReview.Decision.REJECTED:

                content.status = ContentItem.Status.REJECTED
                content.rejection_reason = feedback

            elif decision == ContentReview.Decision.REVISION:

                content.status = ContentItem.Status.REVISION
                content.review_notes = feedback

            content.save()

        return Response({
            "detail": "Review decision recorded successfully.",
            "status": content.status,
            "decision": decision,
            "is_recommendation": (
                decision == ContentReview.Decision.APPROVED
                and role == UserRole.EDITOR
            ),
        })


class PublishContentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        role = get_user_role(request.user)

        if not can_publish(role):
            raise PermissionDenied(
                "You cannot publish content."
            )

        with transaction.atomic():

            content = ContentItem.objects.select_for_update().filter(
                pk=pk
            ).first()

            if not content:
                raise NotFound("Content not found.")

            if (
                role == UserRole.AUTHOR
                and content.author_id != request.user.id
            ):
                raise PermissionDenied(
                    "Authors can only publish their own content."
                )

            if role == UserRole.AUTHOR:

                allowed_statuses = [
                    ContentItem.Status.DRAFT,
                    ContentItem.Status.APPROVED,
                ]

            else:

                allowed_statuses = [
                    ContentItem.Status.APPROVED,
                ]

            if content.status not in allowed_statuses:

                return Response(
                    {
                        "detail": (
                            "This content is not eligible "
                            "for publication."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            content.status = ContentItem.Status.PUBLISHED
            content.published_at = timezone.now()

            content.save(
                update_fields=[
                    "status",
                    "published_at",
                    "updated_at",
                ]
            )

        return Response({
            "detail": "Content published successfully.",
            "status": content.status,
            "published_at": content.published_at,
        })
class ContentViewCountView(APIView):

    permission_classes = [AllowAny]

    def post(self, request, pk):

        content = ContentItem.objects.filter(
            pk=pk,
            status=ContentItem.Status.PUBLISHED,
            published_at__lte=timezone.now(),
        ).first()

        if not content:
            raise NotFound("Published content not found.")

        session_key = f"content_view_{content.id}"

        if request.session.get(session_key):

            return Response({
                "detail": "View already recorded."
            })

        with transaction.atomic():
            ContentItem.objects.filter(
                pk=content.id
            ).update(
                views=F("views") + 1
            )
            ContentViewEvent.objects.create(content=content)

        request.session[session_key] = True

        return Response({
            "detail": "View recorded."
        })


class ContentVersionListView(generics.ListAPIView):

    serializer_class = ContentVersionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        content = ContentItem.objects.filter(
            pk=self.kwargs["pk"]
        ).first()

        if not content:
            return ContentVersion.objects.none()

        role = get_user_role(self.request.user)

        if (
            content.author_id != self.request.user.id
            and role not in [
                UserRole.EDITOR,
                UserRole.ADMINISTRATOR,
                UserRole.SUPER_ADMINISTRATOR,
            ]
        ):
            raise PermissionDenied(
                "You cannot view these content versions."
            )

        return content.versions.select_related("edited_by")

class PublicContentDetailView(generics.RetrieveAPIView):

    serializer_class = ContentItemSerializer

    permission_classes = [AllowAny]

    lookup_field = "slug"

    def get_queryset(self):

        return ContentItem.objects.filter(
            status=ContentItem.Status.PUBLISHED,
            published_at__isnull=False,
            published_at__lte=timezone.now(),
        ).select_related(
            "author",
            "category",
            "topic",
        )


class ContentReviewListView(generics.ListAPIView):

    serializer_class = ContentReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        role = get_user_role(self.request.user)

        if role not in [
            UserRole.EDITOR,
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:
            raise PermissionDenied(
                "You cannot access editorial review history."
            )

        queryset = ContentReview.objects.select_related(
            "content",
            "reviewer",
        )

        content_id = self.request.query_params.get("content")

        if content_id:
            queryset = queryset.filter(
                content_id=content_id
            )

        return queryset


# ==========================================
# ARCHIVE CONTENT
# ==========================================

class ArchiveContentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        role = get_user_role(request.user)

        if role not in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPER_ADMINISTRATOR,
        ]:
            raise PermissionDenied(
                "Only Administrators can archive content."
            )

        with transaction.atomic():

            content = ContentItem.objects.select_for_update().filter(
                pk=pk
            ).first()

            if not content:
                raise NotFound("Content not found.")

            if content.status == ContentItem.Status.ARCHIVED:

                return Response({
                    "detail": "This content is already archived."
                })

            if content.status not in [
                ContentItem.Status.PUBLISHED,
                ContentItem.Status.APPROVED,
                ContentItem.Status.REJECTED,
                ContentItem.Status.DRAFT,
            ]:
                return Response(
                    {
                        "detail": (
                            "Content in its current workflow state "
                            "cannot be archived."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            previous_status = content.status
            content.status = ContentItem.Status.ARCHIVED

            content.save(
                update_fields=[
                    "status",
                    "updated_at",
                ]
            )

            record_activity(
                actor=request.user,
                action=AuditLog.Action.CONTENT_ARCHIVED,
                description=(
                    f"{request.user.username} archived "
                    f"'{content.title}'."
                ),
                target_type="content",
                target_id=content.id,
                metadata={"previous_status": previous_status},
            )

        return Response({
            "detail": "Content archived successfully.",
            "content_id": str(content.id),
            "status": content.status,
        })