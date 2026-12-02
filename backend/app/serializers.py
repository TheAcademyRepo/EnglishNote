from django.contrib.auth import get_user_model

from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator

from django.contrib.auth.tokens import default_token_generator
from rest_framework import serializers
from .models import (
    Post,
    Topic,
    Category,
    Comment,
    Note,
    Subject,
    NoteProgress,
    NoteReadingHistory,
    Dailypost,
)
User = get_user_model()






from django.utils.text import slugify
from rest_framework import serializers

from .models import Subject, Topic, Category


class SubjectSerializer(serializers.ModelSerializer):

    topics_count = serializers.SerializerMethodField()

    class Meta:
        model = Subject

        fields = [
            "id",
            "title",
            "slug",
            "topics_count",
        ]

        read_only_fields = [
            "id",
            "slug",
            "topics_count",
        ]

    def get_topics_count(self, obj):
        return obj.topics.count()

    def validate_title(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Subject title cannot be empty."
            )

        return value


class TopicSerializer(serializers.ModelSerializer):

    subject_name = serializers.CharField(
        source="subject.title",
        read_only=True
    )

    class Meta:
        model = Topic

        fields = [
            "id",
            "name",
            "slug",
            "subject",
            "subject_name",
        ]

        read_only_fields = [
            "id",
            "slug",
        ]

    def validate_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Topic name cannot be empty."
            )

        return value


class CategorySerializer(serializers.ModelSerializer):

    posts_count = serializers.SerializerMethodField()

    class Meta:
        model = Category

        fields = [
            "id",
            "name",
            "slug",
            "posts_count",
        ]

        read_only_fields = [
            "id",
            "slug",
            "posts_count",
        ]

    def get_posts_count(self, obj):
        return obj.posts.count()

    def validate_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Category name cannot be empty."
            )

        return value




class PostSerializer(serializers.ModelSerializer):

    category_id = serializers.IntegerField(
        source="category.id",
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True
    )

    author_username = serializers.CharField(
        source="author.username",
        read_only=True
    )

    class Meta:
        model = Post

        fields = [
            "id",
            "title",
            "slug",
            "content",
            "category",
            "category_id",
            "category_name",
            "category_slug",
            "author",
            "author_username",
            "created_at",
            "image",
            "views",
            "likes",
        ]

        read_only_fields = [
            "id",
            "slug",
            "author",
            "author_username",
            "created_at",
            "views",
            "likes",
        ]


class NoteSerializer(serializers.ModelSerializer):

    topic_id = serializers.PrimaryKeyRelatedField(
        queryset=Topic.objects.all(),
        source="topic",
        write_only=True,
        required=False
    )

    topic_name = serializers.CharField(
        source="topic.name",
        read_only=True
    )

    topic_slug = serializers.CharField(
        source="topic.slug",
        read_only=True
    )

    subject_name = serializers.CharField(
        source="topic.subject.title",
        read_only=True
    )

    subject_slug = serializers.CharField(
        source="topic.subject.slug",
        read_only=True
    )

    author_username = serializers.CharField(
        source="author.username",
        read_only=True
    )

    class Meta:

        model = Note

        fields = [
            "id",
            "title",
            "slug",
            "content",
            "topic",
            "topic_id",
            "topic_name",
            "topic_slug",
            "subject_name",
            "subject_slug",
            "author",
            "author_username",
            "image",
            "order",
            "created_at",
            "views",
            "likes",
        ]

        read_only_fields = [
            "id",
            "slug",
            "author",
            "author_username",
            "created_at",
            "views",
            "likes",
        ]

    def validate_title(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Lesson title cannot be empty."
            )

        return value

    def validate_order(self, value):

        if value < 0:
            raise serializers.ValidationError(
                "Lesson order cannot be negative."
            )

        return value



class NoteProgressSerializer(serializers.ModelSerializer):

    note_title = serializers.CharField(
        source="note.title",
        read_only=True
    )

    note_slug = serializers.CharField(
        source="note.slug",
        read_only=True
    )

    topic_name = serializers.CharField(
        source="note.topic.name",
        read_only=True
    )

    subject_name = serializers.CharField(
        source="note.topic.subject.title",
        read_only=True
    )

    class Meta:

        model = NoteProgress

        fields = [
            "id",
            "note",
            "note_title",
            "note_slug",
            "topic_name",
            "subject_name",
            "progress_percent",
            "last_position",
            "completed",
            "completed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "note",
            "note_title",
            "note_slug",
            "topic_name",
            "subject_name",
            "completed_at",
            "created_at",
            "updated_at",
        ]

    def validate_progress_percent(self, value):

        if not 0 <= value <= 100:

            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )

        return value


class NoteReadingHistorySerializer(
    serializers.ModelSerializer
):

    note_title = serializers.CharField(
        source="note.title",
        read_only=True
    )

    note_slug = serializers.CharField(
        source="note.slug",
        read_only=True
    )

    topic_name = serializers.CharField(
        source="note.topic.name",
        read_only=True
    )

    subject_name = serializers.CharField(
        source="note.topic.subject.title",
        read_only=True
    )

    class Meta:

        model = NoteReadingHistory

        fields = [
            "id",
            "note",
            "note_title",
            "note_slug",
            "topic_name",
            "subject_name",
            "read_count",
            "first_read_at",
            "last_read_at",
        ]

        read_only_fields = fields



class DailypostSerializer(serializers.ModelSerializer):

    author_username = serializers.CharField(
        source="author.username",
        read_only=True
    )

    class Meta:
        model = Dailypost

        fields = [
            "id",
            "title",
            "slug",
            "content",
            "author",
            "author_username",
            "created_at",
            "views",
            "likes",
            "image",
        ]

        read_only_fields = [
            "id",
            "slug",
            "author",
            "author_username",
            "created_at",
            "views",
            "likes",
        ]
class CommentSerializer(serializers.ModelSerializer):
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            "id",
            "post",
            "parent",
            "name",
            "email",
            "content",
            "created_at",
            "replies",
        ]

        read_only_fields = [
            "id",
            "post",
            "created_at",
            "replies",
        ]

    def get_replies(self, obj):
        replies = obj.replies.all().order_by("created_at")
        return CommentSerializer(
            replies,
            many=True
        ).data




class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )

        return value

    def validate_email(self, value):
        value = value.lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"]
        )

        return user


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)

    new_password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    def validate_old_password(self, value):
        user = self.context["request"].user

        if not user.check_password(value):
            raise serializers.ValidationError(
                "Current password is incorrect."
            )

        return value

    def validate_new_password(self, value):
        user = self.context["request"].user

        validate_password(
            value,
            user=user
        )

        return value

    def save(self, **kwargs):
        user = self.context["request"].user

        user.set_password(
            self.validated_data["new_password"]
        )

        user.save()

        return user


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()



class ResetPasswordSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    token = serializers.CharField()
    new_password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    def validate(self, data):
        User = get_user_model()

        try:
            user = User.objects.get(id=data["user_id"])
        except User.DoesNotExist:
            raise serializers.ValidationError({
                "user_id": "Invalid user."
            })

        # Check the password-reset token
        if not default_token_generator.check_token(
            user,
            data["token"]
        ):
            raise serializers.ValidationError({
                "token": "Invalid or expired reset token."
            })

        # Check the new password against Django's
        # configured password validators
        validate_password(
            data["new_password"],
            user=user
        )

        data["user"] = user

        return data

    def save(self, **kwargs):
        user = self.validated_data["user"]

        user.set_password(
            self.validated_data["new_password"]
        )

        user.save()

        return user


class VerifyEmailSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    token = serializers.CharField()

    def validate(self, data):
        User = get_user_model()

        try:
            user = User.objects.get(id=data["user_id"])
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {"user_id": "Invalid user."}
            )

        if not default_token_generator.check_token(
            user,
            data["token"]
        ):
            raise serializers.ValidationError(
                {"token": "Invalid or expired verification token."}
            )

        data["user"] = user
        return data

    def save(self, **kwargs):
        user = self.validated_data["user"]

        user.email_verified = True
        user.save(update_fields=["email_verified"])

        return user

class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()