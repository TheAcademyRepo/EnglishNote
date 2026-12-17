from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from .models import ContentItem, ContentReview, ContentVersion, ContentTag


class ContentItemSerializer(serializers.ModelSerializer):

    title = serializers.CharField(required=False, allow_blank=True, max_length=255)
    tags = serializers.ListField(child=serializers.CharField(max_length=60), required=False, write_only=True)
    tag_names = serializers.SerializerMethodField()

    def get_tag_names(self, obj):
        return list(obj.tags.values_list("name", flat=True))

    def _save_tags(self, instance, names):
        if names is None:
            return
        tags = []
        for raw_name in names:
            name = " ".join(str(raw_name).strip().lstrip("#").split())
            if not name:
                continue
            from django.utils.text import slugify
            base = slugify(name)[:80] or "tag"
            slug = base
            counter = 1
            while ContentTag.objects.filter(slug=slug).exclude(name__iexact=name).exists():
                suffix = f"-{counter}"
                slug = f"{base[:80-len(suffix)]}{suffix}"
                counter += 1
            tag, _ = ContentTag.objects.get_or_create(slug=slug, defaults={"name": name[:60]})
            tags.append(tag)
        instance.tags.set(tags)

    def create(self, validated_data):
        names = validated_data.pop("tags", None)
        instance = super().create(validated_data)
        self._save_tags(instance, names)
        return instance

    def update(self, instance, validated_data):
        names = validated_data.pop("tags", None)
        instance = super().update(instance, validated_data)
        self._save_tags(instance, names)
        return instance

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
            "tags",
            "tag_names",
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

        if content_type != ContentItem.ContentType.DAILY and not attrs.get("title", getattr(self.instance, "title", "")).strip():
            raise serializers.ValidationError({"title": "A title is required for this content type."})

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