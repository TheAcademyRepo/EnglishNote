from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from .models import ContentItem, ContentReview, ContentVersion


class ContentItemSerializer(serializers.ModelSerializer):

    save_as_draft = serializers.BooleanField(
        write_only=True,
        required=False
    )

    author_username = serializers.CharField(
        source="author.username",
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    topic_name = serializers.CharField(
        source="topic.name",
        read_only=True
    )

    class Meta:
        model = ContentItem

        fields = [
            "id",
            "content_type",
            "save_as_draft",
            "title",
            "slug",
            "excerpt",
            "seo_title",
            "seo_description",
            "focus_keyword",
            "canonical_url",
            "og_title",
            "og_description",
            "no_index",
            "no_follow",
            "body",
            "image",
            "author",
            "author_username",
            "category",
            "category_name",
            "topic",
            "topic_name",
            "status",
            "review_notes",
            "rejection_reason",
            "scheduled_at",
            "published_at",
            "views",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "author",
            "status",
            "review_notes",
            "rejection_reason",
            "published_at",
            "views",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        attrs = super().validate(attrs)

        content_type = attrs.get(
            "content_type",
            getattr(self.instance, "content_type", None)
        )

        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        topic = attrs.get(
            "topic",
            getattr(self.instance, "topic", None)
        )

        if content_type in [
            ContentItem.ContentType.BLOG,
            ContentItem.ContentType.POST,
        ]:
            if not category:
                raise serializers.ValidationError({
                    "category": "A category is required."
                })

        if content_type == ContentItem.ContentType.NOTE:
            if not topic:
                raise serializers.ValidationError({
                    "topic": "A topic is required."
                })

        return attrs

    def validate_content_type(self, value):

        request = self.context.get("request")

        if not request:
            return value

        from app.role_permissions import get_user_role

        role = get_user_role(request.user)

        permissions = {
            ContentItem.ContentType.BLOG: [
                "contributor",
                "author",
                "administrator",
                "super_administrator",
            ],

            ContentItem.ContentType.POST: [
                "contributor",
                "author",
                "administrator",
                "super_administrator",
            ],

            ContentItem.ContentType.NOTE: [
                "contributor",
                "author",
                "editor",
                "administrator",
                "super_administrator",
            ],

            ContentItem.ContentType.DAILY: [
                "author",
                "administrator",
                "super_administrator",
            ],
        }

        allowed_roles = permissions.get(value, [])

        if role not in allowed_roles:
            raise PermissionDenied(
                "You are not permitted to create this content."
            )

        return value


class ContentReviewSerializer(serializers.ModelSerializer):

    reviewer_username = serializers.CharField(
        source="reviewer.username",
        read_only=True
    )

    class Meta:
        model = ContentReview

        fields = [
            "id",
            "content",
            "reviewer",
            "reviewer_username",
            "decision",
            "feedback",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "reviewer",
            "created_at",
        ]


class ContentVersionSerializer(serializers.ModelSerializer):

    editor_username = serializers.CharField(
        source="edited_by.username",
        read_only=True
    )

    class Meta:
        model = ContentVersion

        fields = [
            "id",
            "title",
            "body",
            "editor_username",
            "created_at",
        ]